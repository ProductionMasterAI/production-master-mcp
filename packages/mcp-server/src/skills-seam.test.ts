import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Server as NodeServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client as ModernClient,
  StreamableHTTPClientTransport as ModernHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { SkillsClient } from '@modelcontextprotocol/client/ext/skills';
// A real 2025-11-25 (`initialize`-handshake) client, the kind already deployed.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {
  closedPort,
  feedPayload,
  startSkillsUpstream,
  type FeedPayload,
  type SkillsUpstream,
} from './__fixtures__/skills-upstream.js';
import { createHttpServer } from './http.js';
import { PACKAGE_VERSION } from './version.js';

/**
 * Seam test for served skills over Streamable HTTP. The real relay
 * (`createHttpServer()` on a real socket) is driven by a real v2 MCP client
 * pinned to 2026-07-28 and its `SkillsClient`, which verifies every file it
 * reads against the listing. The only stand-in is the hosted service: a
 * 127.0.0.1 server answering `GET /v1/mcp/skills` with the hosted response
 * shape (see `__fixtures__/skills-upstream.ts`). Each test uses its own
 * bearer, because the relay's cache is per bearer and process-wide.
 */

const SNAPSHOT_TOOLS = JSON.parse(
  readFileSync(new URL('./__snapshots__/tool-surface.json', import.meta.url), 'utf8'),
) as Array<Record<string, unknown>>;

/** What a listing must carry for `payload`: one entry per skill, each file's URI, digest and size as served. */
function expectedResources(payload: FeedPayload) {
  return payload.skills.map((skill) => ({
    uri: `${payload.baseUri}${skill.path}/SKILL.md`,
    resources: skill.files
      .map((file) => ({
        uri: `${payload.baseUri}${skill.path}/${file.path}`,
        digest: `sha256:${file.sha256}`,
        size: file.size,
      }))
      .sort((a, b) => (a.uri < b.uri ? -1 : 1)),
  }));
}

describe('served skills over Streamable HTTP (seam)', () => {
  let upstream: SkillsUpstream;
  let mcpServer: NodeServer;
  let mcpUrl: URL;

  beforeAll(async () => {
    upstream = await startSkillsUpstream();
    process.env.PM_API_URL = upstream.url;
    mcpServer = createHttpServer();
    await new Promise<void>((resolve) => mcpServer.listen(0, '127.0.0.1', resolve));
    mcpUrl = new URL(`http://127.0.0.1:${(mcpServer.address() as AddressInfo).port}/mcp`);
  });

  afterAll(async () => {
    await new Promise((resolve) => mcpServer.close(resolve));
    await upstream.close();
    delete process.env.PM_API_URL;
  });

  beforeEach(() => {
    upstream.requests.length = 0;
  });

  async function connectModern(bearer: string): Promise<ModernClient> {
    const client = new ModernClient(
      { name: 'skills-seam-client', version: '0.0.0' },
      { versionNegotiation: { mode: { pin: '2026-07-28' } } },
    );
    await client.connect(
      new ModernHTTPClientTransport(mcpUrl, {
        requestInit: { headers: { authorization: `Bearer ${bearer}` } },
      }),
    );
    return client;
  }

  it('declares the Skills extension without directoryRead, and fetches nothing to do so', async () => {
    const client = await connectModern('seam-discover');
    try {
      expect(client.getNegotiatedProtocolVersion()).toBe('2026-07-28');
      const capabilities = client.getServerCapabilities();
      expect(capabilities?.extensions?.['io.modelcontextprotocol/skills']).toEqual({});
      expect(capabilities?.resources).toBeDefined();
      expect(new SkillsClient(client).supported).toBe(true);
      expect(upstream.feedRequests()).toHaveLength(0);
    } finally {
      await client.close();
    }
  });

  it('lists and reads exactly the entries, digests and bytes the upstream served', async () => {
    const payload = feedPayload();
    const client = await connectModern('seam-ok');
    try {
      const skills = new SkillsClient(client);
      const listing = await skills.list();
      expect(listing.invalid).toEqual([]);
      expect(listing.ttlMs).toBe(300_000);
      expect(listing.cacheScope).toBe('private');
      expect(listing.skills.map(({ uri, resources }) => ({ uri, resources }))).toEqual(expectedResources(payload));
      expect(listing.skills[0]?.frontmatter).toMatchObject({ name: 'example-skill' });

      for (const [index, entry] of listing.skills.entries()) {
        for (const file of payload.skills[index]!.files) {
          const read = await skills.read(entry, file.path);
          // SkillsClient checked size and digest against the listing...
          expect(read.verified).toBe(true);
          // ...and the bytes are the upstream's own, byte for byte.
          expect(Buffer.from(read.bytes).equals(Buffer.from(file.text, 'utf8'))).toBe(true);
          expect(createHash('sha256').update(read.bytes).digest('hex')).toBe(file.sha256);
        }
      }

      const got = await skills.get(listing.skills[0]!.uri);
      expect(got.skill).toEqual(listing.skills[0]);

      // One list, one get and three reads: one upstream fetch, cached for the
      // caller, with the caller's bearer forwarded unchanged.
      expect(upstream.feedRequests()).toEqual([
        { method: 'GET', path: '/v1/mcp/skills', authorization: 'Bearer seam-ok' },
      ]);

      // The tool surface is untouched by the extension.
      const { tools } = await client.listTools();
      expect(tools).toEqual(SNAPSHOT_TOOLS.map(({ execution: _execution, ...rest }) => rest));
    } finally {
      await client.close();
    }
  });

  it('positive control: one corrupted byte upstream is refused, and tools/list still works', async () => {
    const client = await connectModern('seam-corrupt');
    try {
      const failure = await new SkillsClient(client).list().catch((error: unknown) => error);
      expect(failure).toMatchObject({
        code: -32603,
        data: { error: 'upstream_invalid_response', status: 502 },
      });
      expect(String((failure as Error).message)).toMatch(/sha256 does not match its bytes/);
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(20);
    } finally {
      await client.close();
    }
  });

  it('an upstream 401 is upstream_unauthorized on skills/list, with an echoed bearer scrubbed', async () => {
    const client = await connectModern('seam-unauthorized-token');
    try {
      const failure = await new SkillsClient(client).list().catch((error: unknown) => error);
      expect(failure).toMatchObject({ code: -32603, data: { error: 'upstream_unauthorized', status: 401 } });
      expect(JSON.stringify(failure)).not.toContain('seam-unauthorized-token');
      expect(String((failure as Error).message)).not.toContain('seam-unauthorized-token');
      expect((await client.listTools()).tools).toHaveLength(20);
    } finally {
      await client.close();
    }
  });

  it('an upstream 503 skills_unavailable fails skills/list loudly, never as an empty list', async () => {
    const client = await connectModern('seam-unavailable');
    try {
      const failure = await new SkillsClient(client).list().catch((error: unknown) => error);
      expect(failure).toMatchObject({
        code: -32603,
        data: { error: 'upstream_failed', status: 503, message: expect.stringContaining('skills_unavailable') },
      });
      expect((await client.listTools()).tools).toHaveLength(20);
    } finally {
      await client.close();
    }
  });

  it('a skill file read fails with the same error when the feed is down', async () => {
    const client = await connectModern('seam-unavailable-read');
    try {
      const failure = await client
        .readResource({ uri: 'skill://production-master/example-skill/SKILL.md' })
        .catch((error: unknown) => error);
      expect(failure).toMatchObject({ code: -32603, data: { error: 'upstream_failed', status: 503 } });
    } finally {
      await client.close();
    }
  });

  it('an unreachable upstream fails skills/list with upstream_unreachable', async () => {
    const client = await connectModern('seam-unreachable');
    const saved = process.env.PM_API_URL;
    process.env.PM_API_URL = `http://127.0.0.1:${await closedPort()}`;
    try {
      const failure = await new SkillsClient(client).list().catch((error: unknown) => error);
      expect(failure).toMatchObject({ code: -32603, data: { error: 'upstream_unreachable', status: 502 } });
      expect((await client.listTools()).tools).toHaveLength(20);
    } finally {
      process.env.PM_API_URL = saved;
      await client.close();
    }
  });

  describe('2025-11-25 clients are unchanged', () => {
    it('initialize is byte-identical to the M1 snapshot and declares no skills', async () => {
      const res = await fetch(mcpUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          authorization: 'Bearer seam-legacy-raw',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-11-25',
            capabilities: {},
            clientInfo: { name: 'tool-surface-snapshot', version: '0.0.0' },
          },
        }),
      });
      expect(res.status).toBe(200);
      const body = (await res.text()).replace(`"version":"${PACKAGE_VERSION}"`, '"version":"<package-version>"');
      await expect(`${body}\n`).toMatchFileSnapshot('./__snapshots__/initialize-2025-11-25.json');
      expect(upstream.feedRequests()).toHaveLength(0);
    });

    it('a real 2025 client sees no resources or skills capability and fetches no feed', async () => {
      const client = new Client({ name: 'skills-seam-legacy', version: '0.0.0' });
      await client.connect(
        new StreamableHTTPClientTransport(mcpUrl, {
          requestInit: { headers: { authorization: 'Bearer seam-legacy' } },
        }),
      );
      try {
        expect(client.getServerCapabilities()).toEqual({ tools: { listChanged: true } });
        expect((await client.listTools()).tools).toHaveLength(20);
        expect(upstream.feedRequests()).toHaveLength(0);
      } finally {
        await client.close();
      }
    });
  });
});

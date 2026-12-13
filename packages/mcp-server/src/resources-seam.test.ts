import type { Server as NodeServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  Client as ModernClient,
  StreamableHTTPClientTransport as ModernHTTPClientTransport,
} from '@modelcontextprotocol/client';
// A real 2025-11-25 (`initialize`-handshake) client, the kind already deployed.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { EXPECTED_RUN_DONE, startRunsUpstream, type RunsUpstream } from './__fixtures__/runs-upstream.js';
import { createHttpServer } from './http.js';

/**
 * Seam test for the `investigation://` resources over Streamable HTTP. The
 * real relay (`createHttpServer()` on a real socket) is driven by a real v2
 * MCP client pinned to 2026-07-28. The only stand-in is the hosted service: a
 * 127.0.0.1 server answering the public run reads with the hosted response
 * shapes (see `__fixtures__/runs-upstream.ts`), and refusing any other route.
 */

describe('investigation:// resources over Streamable HTTP (seam)', () => {
  let upstream: RunsUpstream;
  let mcpServer: NodeServer;
  let mcpUrl: URL;

  beforeAll(async () => {
    upstream = await startRunsUpstream();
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
      { name: 'resources-seam-client', version: '0.0.0' },
      { versionNegotiation: { mode: { pin: '2026-07-28' } } },
    );
    await client.connect(
      new ModernHTTPClientTransport(mcpUrl, {
        requestInit: { headers: { authorization: `Bearer ${bearer}` } },
      }),
    );
    return client;
  }

  it('lists the two templates (and no enumerated investigation), fetching nothing to do so', async () => {
    const client = await connectModern('pat-seam_list');
    try {
      expect(client.getServerCapabilities()?.resources).toBeDefined();
      const { resourceTemplates } = await client.listResourceTemplates();
      // The skills extension's own `skill://` template sits beside these two.
      const investigationTemplates = resourceTemplates.filter((t) => t.uriTemplate.startsWith('investigation://'));
      expect(investigationTemplates.map(({ uriTemplate, name, mimeType }) => ({ uriTemplate, name, mimeType }))).toEqual([
        { uriTemplate: 'investigation://{investigationId}', name: 'investigation', mimeType: 'application/json' },
        {
          uriTemplate: 'investigation://{investigationId}/report',
          name: 'investigation-report',
          mimeType: 'text/markdown',
        },
      ]);
      const { resources } = await client.listResources();
      expect(resources.filter((r) => r.uri.startsWith('investigation://'))).toEqual([]);
      expect(upstream.requests).toHaveLength(0);
    } finally {
      await client.close();
    }
  });

  it('reads investigation://<id> as the hosted get_investigation JSON, byte for byte, with the bearer forwarded', async () => {
    const client = await connectModern('pat-seam_read');
    try {
      const read = await client.readResource({ uri: 'investigation://run-done' });
      expect(read.contents).toEqual([
        { uri: 'investigation://run-done', mimeType: 'application/json', text: JSON.stringify(EXPECTED_RUN_DONE) },
      ]);
      expect(upstream.requests).toEqual([
        { method: 'GET', path: '/v1/runs/run-done', authorization: 'Bearer pat-seam_read' },
        { method: 'GET', path: '/v1/runs/run-done/events?limit=100', authorization: 'Bearer pat-seam_read' },
      ]);
    } finally {
      await client.close();
    }
  });

  it('reads investigation://<id>/report as the served markdown, and flags a redacted one', async () => {
    const client = await connectModern('pat-seam_report');
    try {
      const read = await client.readResource({ uri: 'investigation://run-done/report' });
      expect(read.contents).toEqual([
        {
          uri: 'investigation://run-done/report',
          mimeType: 'text/markdown',
          text: '# Placeholder report\n\nA neutral placeholder body, with a non-ASCII character: é.\n',
        },
      ]);
    } finally {
      await client.close();
    }
    const redacted = await connectModern('pat-seam_noevidence');
    try {
      const read = await redacted.readResource({ uri: 'investigation://run-done/report' });
      expect(read.contents[0]).toMatchObject({ _meta: { evidenceWithheld: true } });
    } finally {
      await redacted.close();
    }
  });

  it('a missing run is a resource-not-found error, never empty contents', async () => {
    const client = await connectModern('pat-seam_missing');
    try {
      const failure = await client.readResource({ uri: 'investigation://no-such-run' }).catch((e: unknown) => e);
      expect(failure).toMatchObject({ code: -32602, message: expect.stringContaining('upstream_not_found') });
    } finally {
      await client.close();
    }
  });

  it('a report not produced yet is report_not_ready (retryable), never an empty report', async () => {
    const client = await connectModern('pat-seam_notready');
    try {
      const failure = await client.readResource({ uri: 'investigation://run-queued/report' }).catch((e: unknown) => e);
      expect(failure).toMatchObject({
        code: -32600,
        data: { error: 'report_not_ready', retryable: true },
      });
    } finally {
      await client.close();
    }
  });

  it('a token without reports:read is refused with the scope named', async () => {
    const client = await connectModern('pat-seam_noreports');
    try {
      const failure = await client.readResource({ uri: 'investigation://run-done/report' }).catch((e: unknown) => e);
      expect(failure).toMatchObject({
        code: -32600,
        data: { error: 'upstream_forbidden', status: 403, requiredScope: 'reports:read' },
      });
    } finally {
      await client.close();
    }
  });

  it('an upstream 401 echoing the bearer is upstream_unauthorized with the bearer scrubbed; tools still list', async () => {
    const bearer = 'pat-seam_unauthorized_secret';
    const client = await connectModern(bearer);
    try {
      const failure = await client.readResource({ uri: 'investigation://run-done' }).catch((e: unknown) => e);
      expect(failure).toMatchObject({ code: -32600, data: { error: 'upstream_unauthorized', status: 401 } });
      expect(JSON.stringify(failure)).not.toContain(bearer);
      expect(String((failure as Error).message)).not.toContain(bearer);
      expect((await client.listTools()).tools).toHaveLength(20);
    } finally {
      await client.close();
    }
  });

  it('a 2025-11-25 client sees no resources capability and cannot reach the templates', async () => {
    const client = new Client({ name: 'resources-seam-legacy', version: '0.0.0' });
    await client.connect(
      new StreamableHTTPClientTransport(mcpUrl, {
        requestInit: { headers: { authorization: 'Bearer pat-seam_legacy' } },
      }),
    );
    try {
      expect(client.getServerCapabilities()).toEqual({ tools: { listChanged: true } });
      const failure = await client.readResource({ uri: 'investigation://run-done' }).catch((e: unknown) => e);
      expect(failure).toBeInstanceOf(Error);
      expect(upstream.requests).toHaveLength(0);
    } finally {
      await client.close();
    }
  });
});

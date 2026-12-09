import { createServer as createNodeServer, type Server as NodeServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Client as ModernClient } from '@modelcontextprotocol/client';
import { StdioClientTransport as ModernStdioClientTransport } from '@modelcontextprotocol/client/stdio';
// The 1.x SDK is kept as a dev dependency for one reason: it is a real
// 2025-11-25 (`initialize`-handshake) client, the kind already deployed.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { wireToolName } from '@production-master/mcp-tool-contract';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const repoRoot = path.resolve(packageRoot, '..', '..');
const binPath = path.join(packageRoot, 'dist', 'bin.js');
// Read off disk, not through src/version.ts, so the assertion can catch that module being wrong.
const packageJsonVersion = (
  JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf8')) as { version: string }
).version;

/**
 * Seam test for the stdio transport. Builds the real package (so `dist/bin.js`
 * matches what `npx production-master-mcp` actually ships) and spawns it as a
 * real child process via the real `StdioClientTransport`+`Client` — the same
 * wire a local MCP host (Claude Desktop, Cursor) speaks. Only the upstream
 * `/v1/*` REST API is a stand-in.
 */
/**
 * Recursively sorts object keys. Key order in a JSON object carries no
 * meaning (and SDKs differ in it); array order — the tool order, a schema's
 * `required` list — is kept, because it is part of what a client sees.
 */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record)
        .sort()
        .map((key) => [key, canonical(record[key])]),
    );
  }
  return value;
}

describe('stdio transport (seam)', () => {
  let upstream: NodeServer;
  let upstreamRequests: Array<{ path: string; authorization?: string }>;
  let upstreamPort: number;

  beforeAll(() => {
    execFileSync('npm', ['run', 'build', '--workspace=@production-master/mcp'], {
      cwd: repoRoot,
      stdio: 'inherit',
    });
  }, 60_000);

  beforeAll(async () => {
    upstreamRequests = [];
    upstream = createNodeServer((req, res) => {
      upstreamRequests.push({ path: req.url ?? '', authorization: req.headers.authorization });
      if (req.url === '/v1/runs/inv-1') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ id: 'inv-1', status: 'complete', mode: 'deep' }));
        return;
      }
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'not_found' }));
    });
    await new Promise<void>((resolve) => upstream.listen(0, resolve));
    upstreamPort = (upstream.address() as AddressInfo).port;
  });

  afterAll(async () => {
    await new Promise((resolve) => upstream.close(resolve));
  });

  afterEach(() => {
    upstreamRequests = [];
  });

  it('lists all 20 investigation tools over a real spawned stdio process', async () => {
    const client = new Client({ name: 'seam-test-client', version: '0.0.0' });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [binPath],
      env: {
        PM_SESSION_JWT: 'test-session-jwt',
        PM_API_URL: `http://127.0.0.1:${upstreamPort}`,
      },
    });
    await client.connect(transport);
    try {
      // Reported by the spawned dist build, compared to the manifest npm publishes.
      expect(client.getServerVersion()?.version).toBe(packageJsonVersion);
      const { tools } = await client.listTools();
      expect(tools.length).toBe(20);
      expect(tools.map((t) => t.name)).toContain(wireToolName('get_summary'));
    } finally {
      await client.close();
    }
  }, 30_000);

  it('calls a real tool end-to-end: MCP client -> stdio transport -> router -> upstream REST', async () => {
    const client = new Client({ name: 'seam-test-client', version: '0.0.0' });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [binPath],
      env: {
        PM_SESSION_JWT: 'test-session-jwt',
        PM_API_URL: `http://127.0.0.1:${upstreamPort}`,
      },
    });
    await client.connect(transport);
    try {
      const result = await client.callTool({
        name: wireToolName('get_summary'),
        arguments: { investigationId: 'inv-1' },
      });
      expect(result.isError).not.toBe(true);
      const text = (result.content as Array<{ type: string; text?: string }>)[0]?.text ?? '';
      expect(JSON.parse(text)).toMatchObject({ investigationId: 'inv-1', status: 'complete', mode: 'deep' });
      expect(upstreamRequests).toHaveLength(1);
      expect(upstreamRequests[0]?.authorization).toBe('Bearer test-session-jwt');
    } finally {
      await client.close();
    }
  }, 30_000);

  it('tools/list over raw stdio matches the committed tool-surface snapshot', async () => {
    // SDK-free client side, mirroring the HTTP half in `tool-surface.test.ts`:
    // both transports compare against the one snapshot taken on main before the
    // server's SDK changed. A cursor would mean an unfollowed second page.
    const child = spawn(process.execPath, [binPath], {
      env: {
        PATH: process.env.PATH,
        PM_SESSION_JWT: 'tool-surface-snapshot',
        PM_API_URL: `http://127.0.0.1:${upstreamPort}`,
      },
    });
    const pending = new Map<number, (message: { result?: unknown }) => void>();
    createInterface({ input: child.stdout }).on('line', (line) => {
      const message = JSON.parse(line) as { id?: number; result?: unknown };
      if (typeof message.id === 'number') pending.get(message.id)?.(message);
    });
    const request = (body: { id: number }) =>
      new Promise<{ result?: unknown }>((resolve) => {
        pending.set(body.id, resolve);
        child.stdin.write(`${JSON.stringify(body)}\n`);
      });
    try {
      const init = (await request({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-11-25',
          capabilities: {},
          clientInfo: { name: 'tool-surface-snapshot', version: '0.0.0' },
        },
      } as { id: number })) as { result: { protocolVersion: string } };
      expect(init.result.protocolVersion).toBe('2025-11-25');
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
      const { result } = (await request({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
        params: {},
      } as { id: number })) as { result: { tools: unknown[]; nextCursor?: string } };
      expect(result.nextCursor).toBeUndefined();
      await expect(`${JSON.stringify(canonical(result.tools), null, 2)}\n`).toMatchFileSnapshot(
        './__snapshots__/tool-surface.json',
      );
    } finally {
      child.kill();
    }
  }, 30_000);

  it('a 2026-07-28 client negotiates the new revision, lists the same tools and calls one', async () => {
    const client = new ModernClient(
      { name: 'seam-test-client', version: '0.0.0' },
      { versionNegotiation: { mode: { pin: '2026-07-28' } } },
    );
    const transport = new ModernStdioClientTransport({
      command: process.execPath,
      args: [binPath],
      env: {
        PATH: process.env.PATH ?? '',
        PM_SESSION_JWT: 'test-session-jwt',
        PM_API_URL: `http://127.0.0.1:${upstreamPort}`,
      },
    });
    await client.connect(transport);
    try {
      expect(client.getNegotiatedProtocolVersion()).toBe('2026-07-28');
      const snapshot = JSON.parse(
        readFileSync(new URL('./__snapshots__/tool-surface.json', import.meta.url), 'utf8'),
      ) as Array<Record<string, unknown>>;
      // Minus `execution`, the field the 2026-07-28 revision removed from the wire.
      const { tools } = await client.listTools();
      expect(tools).toEqual(snapshot.map(({ execution: _execution, ...rest }) => rest));

      const result = await client.callTool({
        name: wireToolName('get_summary'),
        arguments: { investigationId: 'inv-1' },
      });
      expect(result.isError).not.toBe(true);
      expect(upstreamRequests).toHaveLength(1);
      expect(upstreamRequests[0]?.authorization).toBe('Bearer test-session-jwt');
    } finally {
      await client.close();
    }
  }, 30_000);

  it('refuses to start without PM_SESSION_JWT (no silent empty-bearer fallback)', async () => {
    const client = new Client({ name: 'seam-test-client', version: '0.0.0' });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [binPath],
      env: { PM_API_URL: `http://127.0.0.1:${upstreamPort}` },
      stderr: 'pipe',
    });
    await expect(client.connect(transport)).rejects.toBeTruthy();
  }, 30_000);
});

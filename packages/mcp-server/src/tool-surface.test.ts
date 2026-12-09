import type { Server as NodeServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpServer } from './http.js';

/**
 * Tool-surface parity snapshot: every tool's name, description and input
 * schema exactly as a client receives them, over BOTH transports (the stdio
 * half lives in `stdio.test.ts`, which already builds `dist/` — building it
 * from two test files at once would race).
 *
 * Deliberately SDK-free on the client side — raw JSON-RPC over `fetch` and
 * over a spawned process's stdin/stdout — so the same test runs unchanged
 * against any server SDK version. The committed snapshot file was produced
 * on `main` while the server still ran `@modelcontextprotocol/sdk` 1.32.x;
 * a server-side SDK change that alters anything a client sees in
 * `tools/list` fails here. Both transports compare against ONE file, so they
 * also cannot drift from each other.
 *
 * The handshake is the 2025-11-25 one, which every server version here
 * speaks. 2026-07-28 clients are covered in `http.test.ts` and
 * `stdio.test.ts`, against this same snapshot minus the one field that
 * revision removed (`execution`).
 */

const SNAPSHOT = './__snapshots__/tool-surface.json';
const LEGACY_PROTOCOL = '2025-11-25';

const INITIALIZE = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: LEGACY_PROTOCOL,
    capabilities: {},
    clientInfo: { name: 'tool-surface-snapshot', version: '0.0.0' },
  },
};
const INITIALIZED = { jsonrpc: '2.0', method: 'notifications/initialized' };
const TOOLS_LIST = { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} };

interface ToolsListResult {
  tools: unknown[];
  nextCursor?: string;
}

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

function snapshotText(result: ToolsListResult): string {
  // A cursor would mean the surface is split over pages this test does not
  // follow; fail loudly rather than snapshot a partial list.
  expect(result.nextCursor).toBeUndefined();
  return `${JSON.stringify(canonical(result.tools), null, 2)}\n`;
}

/** Reads a JSON-RPC response from either a JSON body or an SSE stream. */
async function readJsonRpc(res: Response): Promise<{ result?: unknown; error?: unknown }> {
  const text = await res.text();
  if ((res.headers.get('content-type') ?? '').includes('text/event-stream')) {
    const data = text
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice('data:'.length).trim())
      .filter(Boolean);
    return JSON.parse(data[data.length - 1] ?? '{}') as { result?: unknown };
  }
  return JSON.parse(text) as { result?: unknown };
}

describe('tool surface parity snapshot (raw wire, HTTP)', () => {
  let mcpServer: NodeServer;
  let mcpUrl: URL;

  beforeAll(async () => {
    // Never contacted: tools/list does not reach the upstream.
    process.env.PM_API_URL = 'http://127.0.0.1:9';
    mcpServer = createHttpServer();
    await new Promise<void>((resolve) => mcpServer.listen(0, resolve));
    mcpUrl = new URL(`http://127.0.0.1:${(mcpServer.address() as AddressInfo).port}/mcp`);
  });

  afterAll(async () => {
    await new Promise((resolve) => mcpServer.close(resolve));
    delete process.env.PM_API_URL;
  });

  it('HTTP: tools/list matches the committed snapshot', async () => {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: 'Bearer tool-surface-snapshot',
    };
    const post = (body: unknown, extra: Record<string, string> = {}) =>
      fetch(mcpUrl, { method: 'POST', headers: { ...headers, ...extra }, body: JSON.stringify(body) });

    const init = await post(INITIALIZE);
    expect(init.status).toBe(200);
    const initBody = (await readJsonRpc(init)) as { result: { protocolVersion: string } };
    expect(initBody.result.protocolVersion).toBe(LEGACY_PROTOCOL);
    const ack = await post(INITIALIZED, { 'mcp-protocol-version': LEGACY_PROTOCOL });
    expect(ack.status).toBe(202);

    const list = await post(TOOLS_LIST, { 'mcp-protocol-version': LEGACY_PROTOCOL });
    expect(list.status).toBe(200);
    // The stateless endpoint answers with a plain JSON body, not an SSE stream.
    expect(list.headers.get('content-type')).toContain('application/json');
    const { result } = (await readJsonRpc(list)) as { result: ToolsListResult };
    await expect(snapshotText(result)).toMatchFileSnapshot(SNAPSHOT);
  });
});

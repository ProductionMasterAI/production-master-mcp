import { createHash } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

/**
 * Test-only stand-in for the hosted service's `GET /v1/mcp/skills`, on a real
 * `node:http` socket bound to 127.0.0.1. It answers with the response *shape*
 * the hosted service sends (payload fields, `Cache-Control`, `Vary`, `ETag`
 * with `If-None-Match` → `304`, `401` with `WWW-Authenticate`, `503
 * skills_unavailable` with `Retry-After`).
 *
 * The skill text is a neutral placeholder written for these tests. It is not,
 * and must never become, a copy of any skill the hosted service serves.
 *
 * Excluded from the build (`tsconfig.json`), so it never ships.
 */

export const FEED_BASE_URI = 'skill://production-master/';

export interface FeedFile {
  path: string;
  mediaType: string;
  text: string;
  sha256: string;
  size: number;
}

export interface FeedPayload {
  schemaVersion: number;
  baseUri: string;
  catalogDigest: string;
  skills: Array<{ path: string; files: FeedFile[] }>;
}

/** Two placeholder skills, one with a second file, so listing, multi-file reads and ordering are all exercised. */
export const PLACEHOLDER_SKILLS: Record<string, Record<string, string>> = {
  'example-skill': {
    'SKILL.md': [
      '---',
      'name: example-skill',
      'description: A neutral placeholder skill used only by this repository\'s tests.',
      'metadata:',
      '  version: "0.0.0"',
      '---',
      '',
      '# Example skill',
      '',
      'Placeholder body text. See references/NOTES.md for a second file.',
      '',
    ].join('\n'),
    'references/NOTES.md': '# Notes\n\nA second placeholder file, with a non-ASCII character: é.\n',
  },
  'other-skill': {
    'SKILL.md': [
      '---',
      'name: other-skill',
      'description: Another neutral placeholder skill for ordering and isolation checks.',
      '---',
      '',
      'Placeholder body.',
      '',
    ].join('\n'),
  },
};

function sha256Hex(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Builds a feed payload the way the hosted service does: UTF-8 sizes, hex digests, an opaque catalog digest. */
export function feedPayload(skills: Record<string, Record<string, string>> = PLACEHOLDER_SKILLS): FeedPayload {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  const out = Object.entries(skills).map(([skillPath, files]) => ({
    path: skillPath,
    files: Object.entries(files).map(([path, text]): FeedFile => {
      const bytes = encoder.encode(text);
      const sha256 = sha256Hex(bytes);
      lines.push(`${FEED_BASE_URI}${skillPath}/${path} sha256:${sha256}\n`);
      return { path, mediaType: 'text/markdown', text, sha256, size: bytes.byteLength };
    }),
  }));
  lines.sort();
  return {
    schemaVersion: 1,
    baseUri: FEED_BASE_URI,
    catalogDigest: `sha256:${sha256Hex(lines.join(''))}`,
    skills: out,
  };
}

/**
 * The same payload with ONE byte of one file's text changed and its declared
 * `sha256`/`size` left as they were: the positive control a verifying relay
 * must refuse.
 */
export function corruptedPayload(): FeedPayload {
  const payload = feedPayload();
  const file = payload.skills[0]!.files[0]!;
  const index = file.text.indexOf('Placeholder');
  file.text = `${file.text.slice(0, index)}placeholder${file.text.slice(index + 'Placeholder'.length)}`;
  return payload;
}

export interface UpstreamRequest {
  method: string;
  path: string;
  authorization?: string;
  ifNoneMatch?: string;
}

export interface SkillsUpstream {
  url: string;
  requests: UpstreamRequest[];
  /** Feed requests only. */
  feedRequests(): UpstreamRequest[];
  /** From now on, answer this bearer with `401`, as the service does for a revoked token. */
  revoke(bearer: string): void;
  close(): Promise<void>;
}

function send(res: ServerResponse, status: number, headers: Record<string, string>, body?: string): void {
  res.writeHead(status, headers);
  res.end(body);
}

/**
 * Starts the fake upstream. What it answers is chosen by the bearer the
 * relay forwards, which also proves the bearer reached it unchanged:
 *
 * - `…unauthorized…` → `401`, with the `Authorization` header echoed into the
 *   body (a hostile upstream), to prove the relay scrubs it;
 * - `…unavailable…` → `503 {"error":"skills_unavailable"}` with `Retry-After`;
 * - `…corrupt…` → `200` with {@link corruptedPayload};
 * - `…nostore…` → `200` with `Cache-Control: no-store` and no `ETag`;
 * - `…alt…` → `200` with a different catalog, for cross-caller isolation;
 * - anything else → `200` with {@link feedPayload}, `ETag`, and `304` on a
 *   matching `If-None-Match`.
 */
export async function startSkillsUpstream(): Promise<SkillsUpstream> {
  const requests: UpstreamRequest[] = [];
  const revoked = new Set<string>();

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const authorization = req.headers.authorization;
    const ifNoneMatch = req.headers['if-none-match'];
    requests.push({
      method: req.method ?? '',
      path: req.url ?? '',
      ...(authorization ? { authorization } : {}),
      ...(typeof ifNoneMatch === 'string' ? { ifNoneMatch } : {}),
    });
    if (req.url !== '/v1/mcp/skills' || req.method !== 'GET') {
      send(res, 404, { 'content-type': 'application/json' }, JSON.stringify({ error: 'not_found' }));
      return;
    }
    const bearer = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : '';
    if (!bearer || bearer.includes('unauthorized') || revoked.has(bearer)) {
      send(
        res,
        401,
        { 'content-type': 'application/json', 'www-authenticate': 'Bearer error="invalid_token"' },
        JSON.stringify({ error: 'invalid_token', echoed: authorization ?? null }),
      );
      return;
    }
    if (bearer.includes('unavailable')) {
      send(
        res,
        503,
        { 'content-type': 'application/json', 'retry-after': '5' },
        JSON.stringify({ error: 'skills_unavailable' }),
      );
      return;
    }
    if (bearer.includes('nostore')) {
      send(res, 200, { 'content-type': 'application/json', 'cache-control': 'no-store' }, JSON.stringify(feedPayload()));
      return;
    }
    const payload = bearer.includes('corrupt')
      ? corruptedPayload()
      : bearer.includes('alt')
        ? feedPayload({ 'other-skill': PLACEHOLDER_SKILLS['other-skill']! })
        : feedPayload();
    const etag = `"${payload.catalogDigest}"`;
    const headers = {
      'cache-control': 'private, max-age=300',
      vary: 'Authorization',
      etag,
    };
    if (ifNoneMatch === etag) {
      send(res, 304, headers);
      return;
    }
    send(res, 200, { ...headers, 'content-type': 'application/json' }, JSON.stringify(payload));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    feedRequests: () => requests.filter((r) => r.path === '/v1/mcp/skills'),
    revoke: (bearer) => revoked.add(bearer),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/** A port on 127.0.0.1 with nothing listening: bound, then released. */
export async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

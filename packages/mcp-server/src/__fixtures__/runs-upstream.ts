import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

/**
 * Test-only stand-in for the hosted service's public run reads, on a real
 * `node:http` socket bound to 127.0.0.1:
 *
 *  - `GET /v1/runs/{id}`                           → the run document;
 *  - `GET /v1/runs/{id}/events?limit=100`          → `{ items, nextCursor }`;
 *  - `GET /v1/runs/{id}/report?format=markdown`    → `text/markdown`, with
 *    `x-pm-evidence-withheld` when excerpts were redacted.
 *
 * It answers with the response *shapes* the hosted service sends for those
 * routes to a personal-access-token caller, including its refusals: `404
 * {"error":"not_found"}` for a missing (or hidden) run, `403
 * {"error":"insufficient_scope","requiredScope":…}` for a token without a
 * scope, `401` for a bad token. Any other path or query is a `400`, so a
 * relay calling the wrong route fails loudly instead of reading a default.
 *
 * Every run, event and report here is a neutral placeholder written for these
 * tests; none is a copy of real investigation output.
 *
 * Excluded from the build (`tsconfig.json`), so it never ships.
 */

export interface PlaceholderRun {
  doc: Record<string, unknown>;
  events: Array<Record<string, unknown>>;
  nextCursor?: string;
  report: string;
}

export const PLACEHOLDER_RUNS: Record<string, PlaceholderRun> = {
  'run-done': {
    doc: {
      id: 'run-done',
      status: 'completed',
      mode: 'deep',
      currentPhase: 'report',
      jiraTitle: 'EXAMPLE-1: placeholder ticket',
      outcome: { verdict: 'placeholder-verdict' },
    },
    events: [
      { id: 'ev-1', type: 'step.started', data: { note: 'placeholder' } },
      { id: 'ev-2', type: 'step.completed', data: { note: 'placeholder, with é' } },
    ],
    nextCursor: 'ev-2',
    report: '# Placeholder report\n\nA neutral placeholder body, with a non-ASCII character: é.\n',
  },
  'run-queued': {
    doc: { id: 'run-queued', status: 'queued' },
    events: [],
    report: '',
  },
  'run-waiting': {
    doc: { id: 'run-waiting', status: 'waiting_approval', mode: 'triage', verdict: 'placeholder' },
    events: [{ id: 'ev-9', type: 'step.interrupted', data: {} }],
    report: '   \n',
  },
};

export interface RunsUpstreamRequest {
  method: string;
  path: string;
  authorization?: string;
}

export interface RunsUpstream {
  url: string;
  requests: RunsUpstreamRequest[];
  close(): Promise<void>;
}

function json(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

const RUN_READ = /^\/v1\/runs\/([^/]+)(\/events|\/report)?$/;

/**
 * Starts the fake upstream. What it answers is chosen by the bearer the relay
 * forwards, which also proves the bearer reached it unchanged:
 *
 * - `…unauthorized…` → `401` on every read, with the `Authorization` header
 *   echoed into the body (a hostile upstream), to prove the relay scrubs it;
 * - `…unavailable…`  → `503 {"error":"token_check_unavailable"}`;
 * - `…noevidence…`   → events refused for `evidence:read`; the report served
 *   with `x-pm-evidence-withheld: 1`;
 * - `…noreports…`    → the report refused for `reports:read`;
 * - `…eventsdown…`   → events answer `500`;
 * - anything else    → the placeholder runs above.
 */
export async function startRunsUpstream(): Promise<RunsUpstream> {
  const requests: RunsUpstreamRequest[] = [];

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const authorization = req.headers.authorization;
    requests.push({
      method: req.method ?? '',
      path: req.url ?? '',
      ...(authorization ? { authorization } : {}),
    });
    const url = new URL(req.url ?? '/', 'http://upstream.invalid');
    const match = RUN_READ.exec(url.pathname);
    if (req.method !== 'GET' || !match) {
      json(res, 400, { error: 'unexpected_route', path: req.url });
      return;
    }
    const bearer = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : '';
    if (!bearer || bearer.includes('unauthorized')) {
      json(res, 401, { error: 'invalid_api_token', echoed: authorization ?? null });
      return;
    }
    if (bearer.includes('unavailable')) {
      json(res, 503, { error: 'token_check_unavailable' });
      return;
    }
    const id = decodeURIComponent(match[1]!);
    const run = Object.prototype.hasOwnProperty.call(PLACEHOLDER_RUNS, id) ? PLACEHOLDER_RUNS[id] : undefined;
    if (!run) {
      json(res, 404, { error: 'not_found' });
      return;
    }
    const sub = match[2];
    if (sub === undefined) {
      if (url.search !== '') {
        json(res, 400, { error: 'unexpected_query', path: req.url });
        return;
      }
      json(res, 200, run.doc);
      return;
    }
    if (sub === '/events') {
      if (url.search !== '?limit=100') {
        json(res, 400, { error: 'unexpected_query', path: req.url });
        return;
      }
      if (bearer.includes('noevidence')) {
        json(res, 403, { error: 'insufficient_scope', requiredScope: 'evidence:read' });
        return;
      }
      if (bearer.includes('eventsdown')) {
        json(res, 500, { error: 'internal' });
        return;
      }
      json(res, 200, { items: run.events, ...(run.nextCursor ? { nextCursor: run.nextCursor } : {}) });
      return;
    }
    if (url.search !== '?format=markdown') {
      json(res, 400, { error: 'unexpected_query', path: req.url });
      return;
    }
    if (bearer.includes('noreports')) {
      json(res, 403, { error: 'insufficient_scope', requiredScope: 'reports:read' });
      return;
    }
    res.writeHead(200, {
      'content-type': 'text/markdown; charset=utf-8',
      ...(bearer.includes('noevidence') ? { 'x-pm-evidence-withheld': '1' } : {}),
    });
    res.end(run.report);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/**
 * What the hosted service's own MCP endpoint answers for `investigation://run-done`
 * read by a token holding every read scope, written out by hand from that
 * endpoint's documented response shape rather than computed by the code under
 * test. Key order is part of the bytes.
 */
export const EXPECTED_RUN_DONE = {
  investigationId: 'run-done',
  title: 'EXAMPLE-1: placeholder ticket',
  status: 'completed',
  mode: 'deep',
  phase: 'report',
  verdict: 'placeholder-verdict',
  done: true,
  awaitingDecision: false,
  events: [
    { id: 'ev-1', type: 'step.started', data: { note: 'placeholder' } },
    { id: 'ev-2', type: 'step.completed', data: { note: 'placeholder, with é' } },
  ],
  cursor: 'ev-2',
  hasMore: true,
  consoleUrl: null,
};

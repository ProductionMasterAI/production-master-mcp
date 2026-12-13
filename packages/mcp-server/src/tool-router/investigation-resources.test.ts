import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closedPort } from '../__fixtures__/skills-upstream.js';
import { EXPECTED_RUN_DONE, startRunsUpstream, type RunsUpstream } from '../__fixtures__/runs-upstream.js';
import {
  investigationIdFrom,
  readInvestigation,
  readInvestigationReport,
  REPORT_NOT_READY,
  type ResourceReadResult,
} from './index.js';

function textOf(result: ResourceReadResult): string {
  if (!result.ok) throw new Error(`expected a read, got ${result.error}: ${result.message ?? ''}`);
  return result.text;
}

describe('investigationIdFrom', () => {
  it('decodes a template variable and refuses what cannot be an id', () => {
    expect(investigationIdFrom('run-done')).toBe('run-done');
    expect(investigationIdFrom('a%2Fb')).toBe('a/b');
    expect(investigationIdFrom('')).toBeNull();
    expect(investigationIdFrom(['x'])).toBeNull();
    expect(investigationIdFrom('%E0%A4%A')).toBeNull();
    expect(investigationIdFrom('x'.repeat(128))).toBe('x'.repeat(128));
    expect(investigationIdFrom('x'.repeat(129))).toBeNull();
  });
});

describe('investigation:// reads against the run-read routes', () => {
  let upstream: RunsUpstream;

  beforeAll(async () => {
    upstream = await startRunsUpstream();
    process.env.PM_API_URL = upstream.url;
  });

  afterAll(async () => {
    await upstream.close();
    delete process.env.PM_API_URL;
  });

  beforeEach(() => {
    upstream.requests.length = 0;
  });

  it('answers the hosted get_investigation JSON byte for byte, from the run and its first event page', async () => {
    const result = await readInvestigation('pat-unit', 'run-done');
    expect(textOf(result)).toBe(JSON.stringify(EXPECTED_RUN_DONE));
    expect(upstream.requests).toEqual([
      { method: 'GET', path: '/v1/runs/run-done', authorization: 'Bearer pat-unit' },
      { method: 'GET', path: '/v1/runs/run-done/events?limit=100', authorization: 'Bearer pat-unit' },
    ]);
  });

  it('reads status into done / awaitingDecision and defaults as the hosted endpoint does', async () => {
    expect(JSON.parse(textOf(await readInvestigation('pat-unit', 'run-queued')))).toEqual({
      investigationId: 'run-queued',
      title: 'run-queued',
      status: 'queued',
      mode: 'triage',
      phase: null,
      verdict: null,
      done: false,
      awaitingDecision: false,
      events: [],
      cursor: null,
      hasMore: false,
      consoleUrl: null,
    });
    const waiting = JSON.parse(textOf(await readInvestigation('pat-unit', 'run-waiting'))) as Record<
      string,
      unknown
    >;
    expect(waiting).toMatchObject({ done: false, awaitingDecision: true, verdict: 'placeholder', cursor: 'ev-9' });
  });

  it('says eventsWithheld instead of handing a token without evidence:read an empty page', async () => {
    const parsed = JSON.parse(textOf(await readInvestigation('pat-noevidence', 'run-done'))) as Record<
      string,
      unknown
    >;
    expect(parsed).toMatchObject({ status: 'completed', events: [], cursor: null, hasMore: false, eventsWithheld: true });
    // The flag sits where the hosted endpoint puts it: after hasMore, before consoleUrl.
    expect(Object.keys(parsed).slice(-3)).toEqual(['hasMore', 'eventsWithheld', 'consoleUrl']);
  });

  it('fails the read when the events fail for any other reason (never a silent empty page)', async () => {
    const result = await readInvestigation('pat-eventsdown', 'run-done');
    expect(result).toMatchObject({ ok: false, status: 500, error: 'upstream_failed' });
  });

  it('answers a missing (or hidden) run as upstream_not_found, a bad token as upstream_unauthorized, scrubbed', async () => {
    expect(await readInvestigation('pat-unit', 'no-such-run')).toMatchObject({
      ok: false,
      status: 404,
      error: 'upstream_not_found',
    });
    const bearer = 'pat-unauthorized_secret';
    const refused = await readInvestigation(bearer, 'run-done');
    expect(refused).toMatchObject({ ok: false, status: 401, error: 'upstream_unauthorized' });
    expect(JSON.stringify(refused)).not.toContain(bearer);
    expect(JSON.stringify(refused)).toContain('[redacted]');
  });

  it('marks a 503 token-check outage retryable', async () => {
    expect(await readInvestigation('pat-unavailable', 'run-done')).toMatchObject({
      ok: false,
      status: 503,
      error: 'upstream_failed',
      retryable: true,
    });
  });

  it('encodes the id into the path, so an id cannot pick another route', async () => {
    await readInvestigation('pat-unit', 'run-done/report');
    expect(upstream.requests[0]?.path).toBe('/v1/runs/run-done%2Freport');
  });

  it('reports upstream_unreachable when nothing is listening', async () => {
    const saved = process.env.PM_API_URL;
    process.env.PM_API_URL = `http://127.0.0.1:${await closedPort()}`;
    try {
      expect(await readInvestigation('pat-unit', 'run-done')).toMatchObject({
        ok: false,
        status: 502,
        error: 'upstream_unreachable',
      });
    } finally {
      process.env.PM_API_URL = saved;
    }
  });

  it('reads the report markdown as served, through ?format=markdown', async () => {
    const result = await readInvestigationReport('pat-unit', 'run-done');
    expect(result).toEqual({
      ok: true,
      text: '# Placeholder report\n\nA neutral placeholder body, with a non-ASCII character: é.\n',
    });
    expect(upstream.requests.map((r) => r.path)).toEqual(['/v1/runs/run-done/report?format=markdown']);
  });

  it('flags a redacted report evidenceWithheld', async () => {
    expect(await readInvestigationReport('pat-noevidence', 'run-done')).toMatchObject({
      ok: true,
      evidenceWithheld: true,
    });
  });

  it('answers an empty or blank report as report_not_ready, never as empty text', async () => {
    for (const id of ['run-queued', 'run-waiting']) {
      expect(await readInvestigationReport('pat-unit', id)).toMatchObject({
        ok: false,
        error: REPORT_NOT_READY,
        retryable: true,
      });
    }
  });

  it('names the missing scope when the token cannot read reports', async () => {
    expect(await readInvestigationReport('pat-noreports', 'run-done')).toMatchObject({
      ok: false,
      status: 403,
      error: 'upstream_forbidden',
      requiredScope: 'reports:read',
    });
  });
});

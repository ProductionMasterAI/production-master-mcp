import { fetchUpstream, requestUpstream, type UpstreamFailure } from './upstream.js';

/**
 * The two read-only `investigation://` resources, relayed from the hosted
 * service's public run reads with the caller's own bearer (AD-9 URI scheme,
 * AD-23 pass-through):
 *
 *  - `investigation://{investigationId}`        (`application/json`): where the
 *    run stands plus its first page of event-log lines, read from
 *    `GET /v1/runs/{id}` and `GET /v1/runs/{id}/events`;
 *  - `investigation://{investigationId}/report` (`text/markdown`): the run's
 *    report, read from `GET /v1/runs/{id}/report?format=markdown`.
 *
 * This is a wire-compatible shape, not a new design, in the same way the
 * twenty tools are: the hosted service's own MCP endpoint serves the same two
 * templates, and this module answers with the JSON object that endpoint
 * answers, field for field and in the same order, so one `investigation://`
 * URI reads the same whichever server a client reaches. Nothing here decides
 * anything about a run: every field is the upstream's own value or a direct
 * reading of its `status`, and the scope, tenancy and run-visibility checks
 * all stay upstream (the hosted service answers a hidden run and a missing
 * run with the same 404).
 *
 * One field cannot match: the hosted endpoint knows the web console's origin
 * and links it as `consoleUrl`. This public relay holds no deployment
 * topology (see `config.ts`), so it answers `consoleUrl: null`, which is also
 * the hosted service's own answer when it has no console origin configured.
 *
 * Failures are never empty contents. A run read that fails is an
 * {@link UpstreamFailure} with the usual `upstream_*` code; a report that has
 * not been produced yet is {@link REPORT_NOT_READY}, never an empty text.
 */

export const INVESTIGATION_URI_TEMPLATE = 'investigation://{investigationId}';
export const INVESTIGATION_REPORT_URI_TEMPLATE = 'investigation://{investigationId}/report';

/** The code a report that has not been produced yet carries on the wire (the hosted endpoint's own). */
export const REPORT_NOT_READY = 'report_not_ready';

/** How many event-log lines a read carries: the hosted `get_investigation` default page. */
export const INVESTIGATION_EVENTS_PAGE = 100;

/** The longest id treated as an investigation id; the hosted endpoint uses the same bound. */
const MAX_INVESTIGATION_ID_LENGTH = 128;

/** Run statuses after which nothing more will happen (the hosted endpoint's `done`). */
const TERMINAL_STATUSES = new Set(['completed', 'failed', 'degraded', 'cancelled', 'archived']);
/** Run statuses that wait on a person (the hosted endpoint's `awaitingDecision`). */
const AWAITING_STATUSES = new Set(['waiting_approval', 'paused']);

export interface ResourceReadFailure {
  ok: false;
  status: number;
  error: string;
  message?: string;
  /** Present when the upstream named the scope the caller's token lacks. */
  requiredScope?: string;
  /** A 503 or 429 is "could not check" / "not yet", not a decision; so is a report not ready. */
  retryable?: true;
}

export type ResourceReadResult =
  | { ok: true; text: string; evidenceWithheld?: true }
  | ResourceReadFailure;

/**
 * The investigation id a template matched, decoded, or `null` when it cannot
 * be one. Nothing is looked up for a `null`, so a malformed id is answered as
 * absent without an upstream call.
 */
export function investigationIdFrom(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw === '') return null;
  let id: string;
  try {
    id = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return id !== '' && id.length <= MAX_INVESTIGATION_ID_LENGTH ? id : null;
}

/** The `{ error, requiredScope }` of an upstream 403 body, when it is a JSON scope refusal. */
function scopeRefusal(failure: UpstreamFailure): string | undefined {
  if (failure.status !== 403 || !failure.message) return undefined;
  try {
    const body = JSON.parse(failure.message) as { error?: unknown; requiredScope?: unknown };
    return body.error === 'insufficient_scope' && typeof body.requiredScope === 'string'
      ? body.requiredScope
      : undefined;
  } catch {
    return undefined;
  }
}

/** An upstream failure as a resource failure, with the scope it names and whether a retry can help. */
function readFailure(failure: UpstreamFailure): ResourceReadFailure {
  const requiredScope = scopeRefusal(failure);
  return {
    ...failure,
    ...(requiredScope ? { requiredScope } : {}),
    ...(failure.status === 503 || failure.status === 429 ? { retryable: true as const } : {}),
  };
}

/**
 * Reads `investigation://{investigationId}`: the run, then its first page of
 * events. A token without `evidence:read` still reads where the run stands;
 * the upstream refuses its events with `insufficient_scope`, and the read
 * says `eventsWithheld: true` rather than handing back an empty page that
 * would look like a run with no events. Any other events failure fails the
 * read.
 *
 * @param bearer the caller's own token, forwarded verbatim (AD-23)
 */
export async function readInvestigation(
  bearer: string,
  investigationId: string,
): Promise<ResourceReadResult> {
  const runPath = `/v1/runs/${encodeURIComponent(investigationId)}`;
  const runRes = await requestUpstream<Record<string, unknown>>(bearer, runPath);
  if (!runRes.ok) return readFailure(runRes);
  const run = runRes.data;
  const status = typeof run.status === 'string' ? run.status : null;
  const outcome = (run.outcome ?? {}) as { verdict?: unknown };

  let events: unknown[] = [];
  let cursor: string | null = null;
  let hasMore = false;
  let eventsWithheld = false;
  const evRes = await requestUpstream<{ items?: unknown; nextCursor?: unknown }>(
    bearer,
    `${runPath}/events?limit=${INVESTIGATION_EVENTS_PAGE}`,
  );
  if (evRes.ok) {
    events = Array.isArray(evRes.data.items) ? evRes.data.items : [];
    const last = events[events.length - 1] as { id?: unknown } | undefined;
    if (last && typeof last.id === 'string') cursor = last.id;
    hasMore = typeof evRes.data.nextCursor === 'string';
  } else if (scopeRefusal(evRes) === 'evidence:read') {
    eventsWithheld = true;
  } else {
    return readFailure(evRes);
  }

  const content = {
    investigationId,
    title: run.jiraTitle ?? run.id ?? null,
    status,
    // A run document without a mode is a triage run, as the hosted endpoint reads it.
    mode: run.mode ?? 'triage',
    phase: run.currentPhase ?? null,
    verdict: run.verdict ?? outcome.verdict ?? null,
    done: status !== null && TERMINAL_STATUSES.has(status),
    awaitingDecision: status !== null && AWAITING_STATUSES.has(status),
    events,
    cursor,
    hasMore,
    ...(eventsWithheld ? { eventsWithheld: true } : {}),
    consoleUrl: null,
  };
  return { ok: true, text: JSON.stringify(content) };
}

/**
 * Reads `investigation://{investigationId}/report`: the report markdown, with
 * `evidenceWithheld` set when the upstream redacted evidence excerpts for a
 * token without `evidence:read` (`x-pm-evidence-withheld`), so the text alone
 * is never mistaken for the whole report.
 *
 * @param bearer the caller's own token, forwarded verbatim (AD-23)
 */
export async function readInvestigationReport(
  bearer: string,
  investigationId: string,
): Promise<ResourceReadResult> {
  const fetched = await fetchUpstream(
    bearer,
    `/v1/runs/${encodeURIComponent(investigationId)}/report?format=markdown`,
  );
  if (!fetched.ok) return readFailure(fetched);
  let markdown: string;
  try {
    markdown = await fetched.response.text();
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'upstream_invalid_response',
      message: 'the Production Master API dropped the report body mid-response',
    };
  }
  if (markdown.trim() === '') {
    // The hosted tool answers `ready: false` here and the caller polls. A
    // resource has no such field: empty text would read as a real, empty report.
    return {
      ok: false,
      status: 409,
      error: REPORT_NOT_READY,
      message: 'the investigation has not produced a report yet',
      retryable: true,
    };
  }
  return {
    ok: true,
    text: markdown,
    ...(fetched.response.headers.get('x-pm-evidence-withheld') ? { evidenceWithheld: true } : {}),
  };
}

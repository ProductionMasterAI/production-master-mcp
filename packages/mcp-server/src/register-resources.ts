import {
  ProtocolError,
  ProtocolErrorCode,
  ResourceNotFoundError,
  ResourceTemplate,
  type McpServer,
  type ReadResourceResult,
} from '@modelcontextprotocol/server';
import {
  INVESTIGATION_REPORT_URI_TEMPLATE,
  INVESTIGATION_URI_TEMPLATE,
  investigationIdFrom,
  readInvestigation,
  readInvestigationReport,
  scrubToken,
  type ResourceReadFailure,
  type ResourceReadResult,
} from './tool-router/index.js';

export interface ResourcesContext {
  /** The caller's own bearer, forwarded opaquely on every read (AD-23). */
  bearer: string;
}

/** A run moves, so no read is ever reused: the hosted endpoint's own hint for these URIs. */
const RESOURCE_CACHE_HINT = { ttlMs: 0, cacheScope: 'private' as const };

/**
 * A refused read as a JSON-RPC error, never empty contents. A missing run
 * (which upstream also answers for another org's run and a private run) is
 * the SDK's own not-found error, so a host recognises it; everything else
 * carries its code as the message and the same `{ error, status, … }`
 * payload a tool call reports for the same failure.
 */
function refusal(uri: string, failure: ResourceReadFailure): ProtocolError {
  if (failure.status === 404) return new ResourceNotFoundError(uri, failure.error);
  const code =
    failure.status === 400
      ? ProtocolErrorCode.InvalidParams
      : failure.status >= 500
        ? ProtocolErrorCode.InternalError
        : ProtocolErrorCode.InvalidRequest;
  return new ProtocolError(code, failure.error, {
    error: failure.error,
    status: failure.status,
    ...(failure.message ? { message: failure.message } : {}),
    ...(failure.requiredScope ? { requiredScope: failure.requiredScope } : {}),
    ...(failure.retryable ? { retryable: true } : {}),
  });
}

/**
 * Runs one read for the id a template matched. A malformed id is answered as
 * absent without an upstream call; a throw from a layer this relay does not
 * control is `relay_error` with its message scrubbed of the bearer, never let
 * out raw.
 */
async function readFor(
  bearer: string,
  variables: Record<string, string | string[]>,
  read: (bearer: string, investigationId: string) => Promise<ResourceReadResult>,
): Promise<ResourceReadResult> {
  const investigationId = investigationIdFrom(variables.investigationId);
  if (investigationId === null) return { ok: false, status: 404, error: 'not_found' };
  try {
    return await read(bearer, investigationId);
  } catch (error: unknown) {
    return {
      ok: false,
      status: 500,
      error: 'relay_error',
      message: scrubToken(error instanceof Error ? error.message : String(error), bearer),
    };
  }
}

/**
 * Serves the two read-only `investigation://` resource templates on
 * `server`. One definition shared by both transports (`http.ts`, `stdio.ts`),
 * attached only to servers answering 2026-07-28 requests, as the hosted
 * endpoint does: a 2025-11-25 client's `initialize` and `tools/list` stay
 * exactly as before.
 *
 * Templates only: investigations are addressed, never enumerated, so
 * `resources/list` names none of them. Registering fetches nothing; each read
 * goes upstream with the caller's bearer.
 */
export function registerInvestigationResources(server: McpServer, context: ResourcesContext): void {
  server.registerResource(
    'investigation',
    new ResourceTemplate(INVESTIGATION_URI_TEMPLATE, { list: undefined }),
    {
      title: 'Investigation',
      description:
        'Where an investigation stands (status, phase, verdict, whether it is done or waiting on ' +
        'a decision) plus its first page of event-log lines, as JSON.',
      mimeType: 'application/json',
      cacheHint: RESOURCE_CACHE_HINT,
    },
    async (uri, variables): Promise<ReadResourceResult> => {
      const result = await readFor(context.bearer, variables, readInvestigation);
      if (!result.ok) throw refusal(uri.href, result);
      return { contents: [{ uri: uri.href, mimeType: 'application/json', text: result.text }] };
    },
  );

  server.registerResource(
    'investigation-report',
    new ResourceTemplate(INVESTIGATION_REPORT_URI_TEMPLATE, { list: undefined }),
    {
      title: 'Investigation report',
      description:
        "An investigation's report as markdown. Reading it before the run has produced a report " +
        'is an error (`report_not_ready`).',
      mimeType: 'text/markdown',
      cacheHint: RESOURCE_CACHE_HINT,
    },
    async (uri, variables): Promise<ReadResourceResult> => {
      const result = await readFor(context.bearer, variables, readInvestigationReport);
      if (!result.ok) throw refusal(uri.href, result);
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text: result.text,
            // Evidence excerpts were redacted upstream: the text alone must not read as the whole report.
            ...(result.evidenceWithheld ? { _meta: { evidenceWithheld: true } } : {}),
          },
        ],
      };
    },
  );
}

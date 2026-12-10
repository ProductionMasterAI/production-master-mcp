import { ProtocolError, ProtocolErrorCode, type McpServer } from '@modelcontextprotocol/server';
import {
  SkillsExtension,
  type SkillCacheScope,
  type SkillSource,
} from '@modelcontextprotocol/server/ext/skills';
import {
  defaultSkillsFeed,
  scrubToken,
  SKILLS_BASE_URI,
  type RelaySkillCatalog,
  type SkillsFeed,
  type UpstreamFailure,
} from './tool-router/index.js';

export interface SkillsContext {
  /** The caller's own bearer, forwarded opaquely to the skills feed (AD-23). */
  bearer: string;
}

/**
 * What hosts are told about caching `skills/list`, `skills/get` and the skill
 * files: the same hint the hosted service's own MCP endpoint sends, so a
 * host sees one policy whichever server it reaches.
 */
const SKILLS_CACHE_HINT: { ttlMs: number; cacheScope: SkillCacheScope } = {
  ttlMs: 300_000,
  cacheScope: 'private',
};

/**
 * A failed feed fetch as a JSON-RPC error. The `data` carries the same
 * `upstream_*` code and status a tool call reports for the same failure, so
 * a host never has to tell "no skills" from "could not find out" by reading
 * prose. The message is scrubbed of the bearer like every other outbound
 * string.
 */
function feedError(failure: UpstreamFailure, bearer: string): ProtocolError {
  const message = failure.message ? scrubToken(failure.message, bearer) : undefined;
  return new ProtocolError(
    ProtocolErrorCode.InternalError,
    message ? `${failure.error}: ${message}` : failure.error,
    { error: failure.error, status: failure.status, ...(message ? { message } : {}) },
  );
}

/**
 * The caller's catalog, or a thrown {@link ProtocolError}. Anything else that
 * throws on the way (a layer this relay does not control) is reported as
 * `relay_error` with its message scrubbed, never let out raw.
 */
async function catalogFor(feed: SkillsFeed, bearer: string): Promise<RelaySkillCatalog> {
  let result;
  try {
    result = await feed.load(bearer);
  } catch (error: unknown) {
    const message = scrubToken(error instanceof Error ? error.message : String(error), bearer);
    throw new ProtocolError(ProtocolErrorCode.InternalError, `relay_error: ${message}`, {
      error: 'relay_error',
      status: 500,
      message,
    });
  }
  if (!result.ok) throw feedError(result, bearer);
  return result.catalog;
}

/**
 * A `SkillSource` over the hosted service's skills feed for one caller. It
 * holds no skill text of its own: each call loads the caller's verified
 * catalog (see `createSkillsFeed`) and answers from it. No `readDirectory`,
 * so `directoryRead` stays off, and one page only, as on the hosted side.
 */
export function relaySkillSource(bearer: string, feed: SkillsFeed = defaultSkillsFeed): SkillSource {
  return {
    async list(params) {
      if (params.cursor !== undefined) {
        throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'the skill listing has one page');
      }
      const catalog = await catalogFor(feed, bearer);
      return { skills: [...catalog.entries] };
    },
    async get(uri) {
      const catalog = await catalogFor(feed, bearer);
      return catalog.entries.find((entry) => entry.uri === uri);
    },
    async read(uri) {
      const catalog = await catalogFor(feed, bearer);
      const file = catalog.files.get(uri);
      return file === undefined ? undefined : { text: file.text, mimeType: file.mimeType };
    },
  };
}

/**
 * Serves the hosted service's skills on `server` through the MCP Skills
 * extension (SEP-2640), strict, so an invalid entry is an error rather than a
 * silent drop. One definition shared by both transports (`http.ts`,
 * `stdio.ts`), attached only to servers answering 2026-07-28 requests: a
 * 2025-11-25 client's `initialize` and `tools/list` stay exactly as before.
 *
 * Attaching fetches nothing. The feed is read only when a client asks for
 * skills, so `tools/list` and tool calls keep working while the feed is down.
 */
export function registerSkills(
  server: McpServer,
  context: SkillsContext,
  feed: SkillsFeed = defaultSkillsFeed,
): void {
  new SkillsExtension({
    source: relaySkillSource(context.bearer, feed),
    baseUri: SKILLS_BASE_URI,
    cacheHint: SKILLS_CACHE_HINT,
    strict: true,
  }).attach(server);
}

import { createHash } from 'node:crypto';
import { skillEntry, type Skill } from '@modelcontextprotocol/server/ext/skills';
import { fetchUpstream, type UpstreamFailure } from './upstream.js';

/**
 * The hosted service's skills feed (`GET /v1/mcp/skills`), fetched with the
 * caller's own bearer and re-served by this relay over the MCP Skills
 * extension. This repo holds no skill text: every byte served comes from the
 * feed, per caller, at request time.
 */
export const SKILLS_FEED_PATH = '/v1/mcp/skills';

/**
 * Where every skill URI the feed describes lives. Fixed rather than taken from
 * the payload because the extension declares its resource template before
 * any fetch happens; a feed naming a different base is rejected, not
 * re-rooted.
 */
export const SKILLS_BASE_URI = 'skill://production-master/';

/** The one feed payload version this relay understands. Any other value is a refused payload. */
export const SKILLS_FEED_SCHEMA_VERSION = 1;

/**
 * Upper bound on how long a fetched catalog is reused without asking the
 * service again, whatever `max-age` the response carries. Each refetch
 * re-presents the caller's bearer, so this also bounds how long a revoked
 * token could still read a catalog it was shown before.
 */
export const SKILLS_FEED_MAX_FRESH_MS = 300_000;

/** How many callers' catalogs are kept at once; the least recently used is dropped first. */
const DEFAULT_MAX_CACHED_CALLERS = 256;

/** Path segments the feed may use. Anything wider would be percent-encoded into a URI the relay did not compute. */
const SKILL_PATH = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE_SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
const SHA256_HEX = /^[0-9a-f]{64}$/;

export interface SkillFileContent {
  text: string;
  mimeType: string;
}

/** One caller's verified catalog: entries rebuilt with the SDK's `skillEntry()`, and each file's text keyed by URI. */
export interface RelaySkillCatalog {
  readonly entries: readonly Skill[];
  readonly files: ReadonlyMap<string, SkillFileContent>;
  /** The feed's `catalogDigest`, opaque to this relay. */
  readonly catalogDigest: string;
}

export type SkillsFeedResult = { ok: true; catalog: RelaySkillCatalog } | UpstreamFailure;

export interface SkillsFeed {
  /** The caller's catalog: from this caller's cache entry while fresh, else fetched with their bearer. */
  load(bearer: string): Promise<SkillsFeedResult>;
}

export interface SkillsFeedOptions {
  /** Clock, for tests. */
  now?: () => number;
  /** Cache capacity in callers. */
  maxCallers?: number;
}

function sha256Hex(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

function invalid(message: string): UpstreamFailure {
  return { ok: false, status: 502, error: 'upstream_invalid_response', message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isFilePath(path: string): boolean {
  const segments = path.split('/');
  return segments.every((segment) => FILE_SEGMENT.test(segment) && segment !== '.' && segment !== '..');
}

/**
 * Turns one feed payload into a catalog, or names why it is refused. Every
 * file's `size` and `sha256` are checked against the bytes of its own `text`
 * first; the entry is then rebuilt with `skillEntry()` (the SDK's digest,
 * size and frontmatter rules, the same function the hosted service built it
 * with) and must agree with the feed file for file. A single mismatch refuses
 * the whole payload: serving the rest would hand a host a catalog the
 * service never published.
 */
export async function buildRelaySkillCatalog(body: unknown): Promise<RelaySkillCatalog | string> {
  if (!isRecord(body)) return 'the skills feed is not a JSON object';
  if (body.schemaVersion !== SKILLS_FEED_SCHEMA_VERSION) {
    return `unsupported skills feed schemaVersion ${JSON.stringify(body.schemaVersion)} (expected ${SKILLS_FEED_SCHEMA_VERSION})`;
  }
  if (body.baseUri !== SKILLS_BASE_URI) {
    return `unexpected skills feed baseUri ${JSON.stringify(body.baseUri)} (expected ${SKILLS_BASE_URI})`;
  }
  if (typeof body.catalogDigest !== 'string' || body.catalogDigest === '') {
    return 'the skills feed has no catalogDigest';
  }
  if (!Array.isArray(body.skills)) return 'the skills feed has no skills array';

  const encoder = new TextEncoder();
  const entries: Skill[] = [];
  const files = new Map<string, SkillFileContent>();
  const seenSkills = new Set<string>();

  for (const [index, skill] of body.skills.entries()) {
    if (!isRecord(skill) || typeof skill.path !== 'string' || !SKILL_PATH.test(skill.path)) {
      return `skills[${index}] has no valid path`;
    }
    const skillPath = skill.path;
    if (seenSkills.has(skillPath)) return `skill "${skillPath}" is listed more than once`;
    seenSkills.add(skillPath);
    if (!Array.isArray(skill.files) || skill.files.length === 0) {
      return `skill "${skillPath}" has no files`;
    }

    const record: Record<string, string> = {};
    const expected = new Map<string, { digest: string; size: number; content: SkillFileContent }>();
    for (const file of skill.files) {
      if (
        !isRecord(file) ||
        typeof file.path !== 'string' ||
        typeof file.text !== 'string' ||
        typeof file.mediaType !== 'string' ||
        typeof file.sha256 !== 'string' ||
        typeof file.size !== 'number'
      ) {
        return `skill "${skillPath}" has a malformed file entry`;
      }
      const where = `${skillPath}/${file.path}`;
      if (!isFilePath(file.path)) return `${where}: not a plain relative file path`;
      if (Object.hasOwn(record, file.path)) return `${where}: listed more than once`;
      if (!SHA256_HEX.test(file.sha256)) return `${where}: sha256 is not 64 lowercase hex digits`;

      const bytes = encoder.encode(file.text);
      if (bytes.byteLength !== file.size) {
        return `${where}: size ${file.size} does not match its ${bytes.byteLength} bytes`;
      }
      if (sha256Hex(bytes) !== file.sha256) {
        return `${where}: sha256 does not match its bytes`;
      }
      record[file.path] = file.text;
      expected.set(`${SKILLS_BASE_URI}${skillPath}/${file.path}`, {
        digest: `sha256:${file.sha256}`,
        size: file.size,
        content: { text: file.text, mimeType: file.mediaType },
      });
    }

    let entry: Skill;
    try {
      entry = await skillEntry(skillPath, record, { baseUri: SKILLS_BASE_URI });
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      return `skill "${skillPath}" is not a valid skill: ${detail}`;
    }
    if (entry.resources === 'dynamic' || entry.resources.length !== expected.size) {
      return `skill "${skillPath}": the rebuilt entry does not list the feed's files`;
    }
    for (const resource of entry.resources) {
      const want = expected.get(resource.uri);
      if (!want || want.digest !== resource.digest || want.size !== resource.size) {
        return `${resource.uri}: the rebuilt entry does not match the feed`;
      }
      files.set(resource.uri, want.content);
    }
    entries.push(entry);
  }

  entries.sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : 0));
  return { entries, files, catalogDigest: body.catalogDigest };
}

/**
 * How long a response may be reused, from its `Cache-Control`. `no-store`
 * means never keep it; `no-cache`, or no `max-age`, means keep it only to
 * revalidate with its `ETag`. Capped at {@link SKILLS_FEED_MAX_FRESH_MS}.
 */
export function freshnessFrom(cacheControl: string | null): { store: boolean; freshMs: number } {
  let store = true;
  let maxAge: number | undefined;
  let noCache = false;
  for (const raw of (cacheControl ?? '').split(',')) {
    const directive = raw.trim().toLowerCase();
    if (directive === 'no-store') store = false;
    else if (directive === 'no-cache') noCache = true;
    else if (directive.startsWith('max-age=')) {
      const value = directive.slice('max-age='.length).replace(/^"|"$/g, '');
      if (/^\d+$/.test(value)) maxAge = Number(value);
    }
  }
  const freshMs = noCache || maxAge === undefined ? 0 : Math.min(maxAge * 1000, SKILLS_FEED_MAX_FRESH_MS);
  return { store, freshMs };
}

interface CacheEntry {
  catalog: RelaySkillCatalog;
  etag?: string;
  freshUntil: number;
}

/**
 * A skills feed with a per-caller cache.
 *
 * **Keyed by caller, never shared.** The key is the SHA-256 of the caller's
 * bearer, so one caller's entry can never answer another, and the token
 * itself is not held as a key. That is the same rule the response sets with
 * `Cache-Control: private` and `Vary: Authorization`: this relay serves many
 * callers, and a catalog cached for one would otherwise reach a bearer the
 * service never checked.
 *
 * **Honours the response.** An entry is reused while its `max-age` lasts
 * (capped at {@link SKILLS_FEED_MAX_FRESH_MS}), then revalidated with
 * `If-None-Match`: a `304` renews it, and because that request carries the
 * bearer again, a revoked token gets its `401` instead of the old copy.
 *
 * **Never serves stale on failure.** Any failed fetch drops the caller's
 * entry and returns the failure. A stale catalog reported as current, or an
 * empty one reported as "no skills", would hide exactly the outage the
 * caller needs to see.
 */
export function createSkillsFeed(options: SkillsFeedOptions = {}): SkillsFeed {
  const now = options.now ?? Date.now;
  const maxCallers = options.maxCallers ?? DEFAULT_MAX_CACHED_CALLERS;
  const cache = new Map<string, CacheEntry>();
  const inflight = new Map<string, Promise<SkillsFeedResult>>();

  const remember = (key: string, entry: CacheEntry): void => {
    cache.delete(key);
    cache.set(key, entry);
    while (cache.size > maxCallers) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
  };

  const refresh = async (
    bearer: string,
    key: string,
    cached: CacheEntry | undefined,
  ): Promise<SkillsFeedResult> => {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (cached?.etag) headers['if-none-match'] = cached.etag;
    const fetched = await fetchUpstream(
      bearer,
      SKILLS_FEED_PATH,
      { method: 'GET', headers },
      { allowNotModified: cached?.etag !== undefined },
    );
    if (!fetched.ok) {
      cache.delete(key);
      return fetched;
    }
    const res = fetched.response;
    const { store, freshMs } = freshnessFrom(res.headers.get('cache-control'));
    const etag = res.headers.get('etag') ?? undefined;

    if (res.status === 304) {
      // Only ever asked for with a cached entry's ETag, so `cached` is set.
      if (!cached) {
        cache.delete(key);
        return invalid('the skills feed answered 304 to an unconditional request');
      }
      if (store) remember(key, { ...cached, etag: etag ?? cached.etag, freshUntil: now() + freshMs });
      else cache.delete(key);
      return { ok: true, catalog: cached.catalog };
    }

    let body: unknown;
    try {
      body = await res.json();
    } catch {
      cache.delete(key);
      return invalid('the skills feed returned a body that is not valid JSON');
    }
    const built = await buildRelaySkillCatalog(body);
    if (typeof built === 'string') {
      cache.delete(key);
      return invalid(`refused the skills feed: ${built}`);
    }
    if (store && (freshMs > 0 || etag !== undefined)) {
      remember(key, { catalog: built, etag, freshUntil: now() + freshMs });
    } else {
      cache.delete(key);
    }
    return { ok: true, catalog: built };
  };

  return {
    load(bearer: string): Promise<SkillsFeedResult> {
      const key = sha256Hex(bearer);
      const cached = cache.get(key);
      if (cached && now() < cached.freshUntil) {
        remember(key, cached);
        return Promise.resolve({ ok: true, catalog: cached.catalog });
      }
      // One fetch per caller at a time: a host listing skills and reading
      // their files at once shares the one request.
      const pending = inflight.get(key);
      if (pending) return pending;
      const started = refresh(bearer, key, cached).finally(() => inflight.delete(key));
      inflight.set(key, started);
      return started;
    },
  };
}

/** The process-wide feed both transports use. Its cache is per caller (see {@link createSkillsFeed}). */
export const defaultSkillsFeed: SkillsFeed = createSkillsFeed();

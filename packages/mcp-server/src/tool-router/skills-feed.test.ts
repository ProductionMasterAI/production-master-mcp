import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  closedPort,
  corruptedPayload,
  feedPayload,
  startSkillsUpstream,
  type SkillsUpstream,
} from '../__fixtures__/skills-upstream.js';
import {
  buildRelaySkillCatalog,
  createSkillsFeed,
  freshnessFrom,
  SKILLS_FEED_MAX_FRESH_MS,
  type SkillsFeedResult,
} from './index.js';

function catalogOf(result: SkillsFeedResult) {
  if (!result.ok) throw new Error(`expected a catalog, got ${result.error}: ${result.message ?? ''}`);
  return result.catalog;
}

describe('buildRelaySkillCatalog (payload verification)', () => {
  it('rebuilds every entry with skillEntry() and keeps the feed digests, sizes and text', async () => {
    const payload = feedPayload();
    const built = await buildRelaySkillCatalog(payload);
    if (typeof built === 'string') throw new Error(built);
    expect(built.entries.map((e) => e.uri)).toEqual([
      'skill://production-master/example-skill/SKILL.md',
      'skill://production-master/other-skill/SKILL.md',
    ]);
    for (const skill of payload.skills) {
      for (const file of skill.files) {
        const uri = `skill://production-master/${skill.path}/${file.path}`;
        const entry = built.entries.find((e) => e.uri.startsWith(`skill://production-master/${skill.path}/`));
        const resources = entry?.resources === 'dynamic' ? [] : (entry?.resources ?? []);
        expect(resources).toContainEqual({ uri, digest: `sha256:${file.sha256}`, size: file.size });
        expect(built.files.get(uri)).toEqual({ text: file.text, mimeType: 'text/markdown' });
      }
    }
    expect(built.catalogDigest).toBe(payload.catalogDigest);
  });

  it('accepts a deliberately empty catalog as an empty one (skills: [] is a real state)', async () => {
    const built = await buildRelaySkillCatalog({ ...feedPayload({}), skills: [] });
    expect(typeof built).not.toBe('string');
    expect(typeof built !== 'string' && built.entries).toEqual([]);
  });

  it('refuses one changed byte (positive control for the digest check)', async () => {
    expect(await buildRelaySkillCatalog(corruptedPayload())).toMatch(/sha256 does not match its bytes/);
  });

  it('refuses a size that does not match the bytes', async () => {
    const payload = feedPayload();
    payload.skills[0]!.files[0]!.size += 1;
    expect(await buildRelaySkillCatalog(payload)).toMatch(/size \d+ does not match/);
  });

  it('refuses an unknown schemaVersion, a foreign baseUri and a missing catalogDigest', async () => {
    expect(await buildRelaySkillCatalog({ ...feedPayload(), schemaVersion: 2 })).toMatch(/schemaVersion 2/);
    expect(await buildRelaySkillCatalog({ ...feedPayload(), baseUri: 'skill://elsewhere/' })).toMatch(/baseUri/);
    expect(await buildRelaySkillCatalog({ ...feedPayload(), catalogDigest: '' })).toMatch(/catalogDigest/);
    expect(await buildRelaySkillCatalog([])).toMatch(/not a JSON object/);
  });

  it('refuses a skill the SDK would not serve (name not matching its folder)', async () => {
    const payload = feedPayload({ 'renamed-skill': { 'SKILL.md': '---\nname: example-skill\ndescription: x\n---\n' } });
    expect(await buildRelaySkillCatalog(payload)).toMatch(/not a valid skill/);
  });

  it('refuses path traversal and duplicate skills', async () => {
    const traversal = feedPayload();
    traversal.skills[0]!.files[1]!.path = '../escape.md';
    expect(await buildRelaySkillCatalog(traversal)).toMatch(/not a plain relative file path/);
    const duplicate = feedPayload();
    duplicate.skills.push(duplicate.skills[0]!);
    expect(await buildRelaySkillCatalog(duplicate)).toMatch(/more than once/);
  });
});

describe('freshnessFrom (Cache-Control)', () => {
  it('honours max-age, capped, and no-store / no-cache', () => {
    expect(freshnessFrom('private, max-age=300')).toEqual({ store: true, freshMs: 300_000 });
    expect(freshnessFrom('private, max-age=86400')).toEqual({ store: true, freshMs: SKILLS_FEED_MAX_FRESH_MS });
    expect(freshnessFrom('no-store')).toEqual({ store: false, freshMs: 0 });
    expect(freshnessFrom('no-cache, max-age=300')).toEqual({ store: true, freshMs: 0 });
    expect(freshnessFrom(null)).toEqual({ store: true, freshMs: 0 });
  });
});

describe('createSkillsFeed (per-caller cache against a real 127.0.0.1 upstream)', () => {
  let upstream: SkillsUpstream;
  let clock: number;

  beforeAll(async () => {
    upstream = await startSkillsUpstream();
    process.env.PM_API_URL = upstream.url;
  });

  afterAll(async () => {
    await upstream.close();
    delete process.env.PM_API_URL;
  });

  beforeEach(() => {
    upstream.requests.length = 0;
    clock = 1_000_000;
  });

  const feed = () => createSkillsFeed({ now: () => clock });

  it('forwards the bearer unchanged and reuses the catalog while max-age lasts', async () => {
    const f = feed();
    const first = catalogOf(await f.load('caller-a'));
    clock += 299_000;
    const second = catalogOf(await f.load('caller-a'));
    expect(second).toBe(first);
    expect(upstream.feedRequests()).toEqual([
      { method: 'GET', path: '/v1/mcp/skills', authorization: 'Bearer caller-a' },
    ]);
  });

  it('never shares an entry across callers', async () => {
    const f = feed();
    const a = catalogOf(await f.load('caller-a'));
    const b = catalogOf(await f.load('caller-alt'));
    expect(a.entries).toHaveLength(2);
    expect(b.entries.map((e) => e.uri)).toEqual(['skill://production-master/other-skill/SKILL.md']);
    expect(upstream.feedRequests().map((r) => r.authorization)).toEqual(['Bearer caller-a', 'Bearer caller-alt']);
  });

  it('revalidates with If-None-Match once stale, and a 304 renews the same catalog', async () => {
    const f = feed();
    const first = catalogOf(await f.load('caller-b'));
    clock += 301_000;
    const second = catalogOf(await f.load('caller-b'));
    expect(second).toBe(first);
    const requests = upstream.feedRequests();
    expect(requests).toHaveLength(2);
    expect(requests[1]?.ifNoneMatch).toBe(`"${feedPayload().catalogDigest}"`);
    clock += 299_000;
    await f.load('caller-b');
    expect(upstream.feedRequests()).toHaveLength(2);
  });

  it('a token revoked after caching gets its 401 at revalidation, not the old copy', async () => {
    const f = feed();
    catalogOf(await f.load('caller-c'));
    upstream.revoke('caller-c');
    clock += 301_000;
    const result = await f.load('caller-c');
    expect(result).toMatchObject({ ok: false, status: 401, error: 'upstream_unauthorized' });
  });

  it('does not keep a no-store response', async () => {
    const f = feed();
    catalogOf(await f.load('caller-nostore'));
    catalogOf(await f.load('caller-nostore'));
    expect(upstream.feedRequests()).toHaveLength(2);
  });

  it('caches no failure: a 503 is returned each time, never an empty catalog', async () => {
    const f = feed();
    for (let i = 0; i < 2; i++) {
      expect(await f.load('caller-unavailable')).toMatchObject({
        ok: false,
        status: 503,
        error: 'upstream_failed',
        message: expect.stringContaining('skills_unavailable'),
      });
    }
    expect(upstream.feedRequests()).toHaveLength(2);
  });

  it('refuses a corrupted payload as upstream_invalid_response and caches nothing', async () => {
    const f = feed();
    expect(await f.load('caller-corrupt')).toMatchObject({
      ok: false,
      error: 'upstream_invalid_response',
      message: expect.stringMatching(/sha256 does not match its bytes/),
    });
    await f.load('caller-corrupt');
    expect(upstream.feedRequests()).toHaveLength(2);
  });

  it('scrubs a bearer the upstream echoes back into its 401 body', async () => {
    const f = feed();
    const result = await f.load('caller-unauthorized-secret');
    expect(result).toMatchObject({ ok: false, status: 401, error: 'upstream_unauthorized' });
    expect(JSON.stringify(result)).not.toContain('caller-unauthorized-secret');
    expect(JSON.stringify(result)).toContain('[redacted]');
  });

  it('shares one in-flight fetch between concurrent loads by the same caller', async () => {
    const f = feed();
    const [a, b] = await Promise.all([f.load('caller-d'), f.load('caller-d')]);
    expect(catalogOf(a)).toBe(catalogOf(b));
    expect(upstream.feedRequests()).toHaveLength(1);
  });

  it('reports an unreachable upstream as upstream_unreachable', async () => {
    const saved = process.env.PM_API_URL;
    process.env.PM_API_URL = `http://127.0.0.1:${await closedPort()}`;
    try {
      expect(await feed().load('caller-e')).toMatchObject({ ok: false, status: 502, error: 'upstream_unreachable' });
    } finally {
      process.env.PM_API_URL = saved;
    }
  });

  it('evicts the least recently used caller beyond capacity', async () => {
    const f = createSkillsFeed({ now: () => clock, maxCallers: 1 });
    await f.load('caller-f');
    await f.load('caller-g');
    await f.load('caller-f');
    expect(upstream.feedRequests().map((r) => r.authorization)).toEqual([
      'Bearer caller-f',
      'Bearer caller-g',
      'Bearer caller-f',
    ]);
  });
});

import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(repoRoot, 'scripts', 'check-pin-changelog.mjs');

const dirs = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});

function fixture({ claude = '2.1.340', desktop = '3.33.23', changelog }) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pin-changelog-'));
  dirs.push(dir);
  writeFileSync(path.join(dir, '.claude-code-version'), `${claude}\n`);
  writeFileSync(
    path.join(dir, '.cursor-version'),
    `3.11\nchangelog_date: 2026-11-06\ndesktop_cli: ${desktop}\ncli_changelog_date: 2026-11-19\n`,
  );
  if (changelog !== undefined) writeFileSync(path.join(dir, 'CHANGELOG.md'), changelog);
  return dir;
}

function run(dir) {
  const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

const CURSOR_OK =
  '- **Cursor 3.11 (+2026-11-06 / desktop 3.33.23):** desktop pin **3.32.10 → 3.33.23**. Cursor-only.\n';

function changelogWith(unreleased, released = '') {
  return `# Changelog\n\n## [Unreleased]\n${unreleased}\n## [0.1.4] - 2026-11-22\n\n${released}`;
}

describe('check-pin-changelog', () => {
  it('PASSES when the newest Claude Code entry claims the pinned version', () => {
    const dir = fixture({
      changelog: changelogWith(
        CURSOR_OK + '- **Claude Code target bumped to 2.1.340** (from 2.1.327) in `.claude-code-version`.\n',
      ),
    });
    const r = run(dir);
    expect(r.out).toContain('Pinned versions are described');
    expect(r.code).toBe(0);
  });

  it('FAILS when the pin moved but the entry still names the old version (the PR #88 shape)', () => {
    const dir = fixture({
      changelog: changelogWith(
        CURSOR_OK +
          '- **Claude Code target bumped to 2.1.336** (from 2.1.327) in `.claude-code-version`.\n' +
          '  The 2.1.333–2.1.336 follow-up was reviewed for compatibility only.\n',
      ),
    });
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('MISMATCH: .claude-code-version is 2.1.340');
    expect(r.out).toContain('claims 2.1.336');
  });

  it('is not satisfied by a passing mention of the version in prose or sub-bullets', () => {
    const dir = fixture({
      changelog: changelogWith(
        CURSOR_OK +
          '- **Claude Code target bumped to 2.1.336** (from 2.1.327). Release 2.1.340 noted.\n\n' +
          '  - **2.1.340**\'s fix is not applicable.\n' +
          '- **MCP progress notifications (Claude Code 2.1.340).** Bumped to 2.1.340 in docs.\n',
      ),
    });
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('MISMATCH: .claude-code-version is 2.1.340');
  });

  it('does not let a version prefix match (2.1.34 is not 2.1.340)', () => {
    const dir = fixture({
      claude: '2.1.34',
      changelog: changelogWith(CURSOR_OK + '- **Claude Code target bumped to 2.1.340** (from 2.1.336).\n'),
    });
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('MISMATCH: .claude-code-version is 2.1.34,');
  });

  it('FAILS when the Cursor desktop_cli pin is not the newest Cursor entry target', () => {
    const dir = fixture({
      desktop: '3.34.1',
      changelog: changelogWith(CURSOR_OK + '- **Claude Code target bumped to 2.1.340** (from 2.1.336).\n'),
    });
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('MISMATCH: .cursor-version desktop_cli is 3.34.1');
    expect(r.out).toContain('claims 3.33.23');
  });

  it('falls back to the newest released section when [Unreleased] has no entry', () => {
    const dir = fixture({
      changelog: changelogWith(
        '',
        CURSOR_OK + '- **Claude Code target bumped to 2.1.340** (from 2.1.336).\n',
      ),
    });
    expect(run(dir).code).toBe(0);
  });

  it('fails loudly when no claim exists in scope, or the changelog is missing', () => {
    const noClaim = fixture({ changelog: changelogWith(CURSOR_OK) });
    const r = run(noClaim);
    expect(r.code).toBe(1);
    expect(r.out).toContain('STRUCTURE: .claude-code-version is 2.1.340');

    const missing = fixture({ changelog: undefined });
    const m = run(missing);
    expect(m.code).toBe(1);
    expect(m.out).toContain('STRUCTURE: CHANGELOG.md not found');
  });

  it('passes on this repository, and fails on it once the pin moves alone', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'pin-changelog-real-'));
    dirs.push(dir);
    for (const f of ['CHANGELOG.md', '.claude-code-version', '.cursor-version']) {
      copyFileSync(path.join(repoRoot, f), path.join(dir, f));
    }
    expect(run(dir).code).toBe(0);
    writeFileSync(path.join(dir, '.claude-code-version'), '999.0.0\n');
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('MISMATCH: .claude-code-version is 999.0.0');
  });
});

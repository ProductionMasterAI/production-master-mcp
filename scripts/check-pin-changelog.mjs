#!/usr/bin/env node
/**
 * Assert CHANGELOG.md describes the exact version each root pin file holds.
 *
 * THE REAL QUESTION -----------------------------------------------------
 * "What version does the changelog say this pin was moved to most
 * recently, and is that the version the pin file holds?" A pin that moves
 * without its changelog entry moving with it (2.1.336 -> 2.1.340 while the
 * entry still says "bumped to 2.1.336") must fail.
 *
 * THE PROXY THIS AVOIDS --------------------------------------------------
 * "Does the version string appear anywhere in the changelog?" Claude Code
 * entries cite many neighbouring releases in prose ("2.1.333–2.1.336 was
 * reviewed", "2.1.328's fix for ..."), so a membership test can be
 * satisfied by a sentence that never claims the pin moved there. This
 * script reads only CLAIMS: a version that follows "→" / "->", or the words
 * "bumped|advanced|moved|updated|raised to", in the lead paragraph of an
 * entry whose subject IS the platform (the entry text starts with the
 * platform name, optionally bolded).
 *
 * THE MATCH RULE ---------------------------------------------------------
 *   1. Scope: the `## [Unreleased]` section. If it holds no claim entry for
 *      a platform, the newest released `## [x.y.z]` section is used instead.
 *   2. Entry: a top-level `- ` list item; its lead paragraph runs to the
 *      first blank line (sub-bullets and detail prose are excluded).
 *   3. Subject: the lead starts with the platform name (`Claude Code`,
 *      `Cursor`), optionally wrapped in `**`.
 *   4. The TOPMOST such entry in scope that carries at least one claim is
 *      the changelog's statement of the current pin (entries are added
 *      newest-first). The pin's exact version must be one of its claims;
 *      `2.1.34` never matches `2.1.340`.
 *
 * Pins checked:
 *   .claude-code-version  line 1                 -> "Claude Code" entries
 *   .cursor-version       `desktop_cli:` field   -> "Cursor" entries
 *
 * FAILING TO RUN IS A FAILURE ---------------------------------------------
 * A missing file, an unparseable pin, no `[Unreleased]` heading, or no claim
 * entry for a platform in either scoped section is reported as STRUCTURE
 * and exits 1 — never "nothing to compare, looks fine".
 *
 * Usage: node scripts/check-pin-changelog.mjs [repo_root]
 * Exit 0 = every pin is described. Exit 1 = a mismatch or structural failure.
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const problems = [];
function fail(kind, msg) {
  problems.push(`${kind}: ${msg}`);
}

function readText(relPath) {
  const full = path.join(root, relPath);
  if (!existsSync(full)) {
    fail('STRUCTURE', `${relPath} not found — the check cannot run.`);
    return null;
  }
  return readFileSync(full, 'utf8');
}

/** First non-empty line is the version; later lines are `key: value`. */
function parsePinFile(relPath) {
  const text = readText(relPath);
  if (text === null) return null;
  const lines = text
    .split('\n')
    .map((ln) => ln.trim())
    .filter((ln) => ln.length > 0);
  if (lines.length === 0 || lines[0].includes(':')) {
    fail('STRUCTURE', `${relPath}: expected a version on line 1.`);
    return null;
  }
  const fields = { __version__: lines[0] };
  for (const ln of lines.slice(1)) {
    const idx = ln.indexOf(':');
    if (idx === -1) {
      fail('STRUCTURE', `${relPath}: unparseable line ${JSON.stringify(ln)} (expected \`key: value\`).`);
      return null;
    }
    fields[ln.slice(0, idx).trim()] = ln.slice(idx + 1).trim();
  }
  return fields;
}

const PINS = [
  { file: '.claude-code-version', field: '__version__', label: '.claude-code-version', platform: 'Claude Code' },
  { file: '.cursor-version', field: 'desktop_cli', label: '.cursor-version desktop_cli', platform: 'Cursor' },
];

/** Split CHANGELOG into `## ` sections: [{ heading, body }]. */
function sections(changelog) {
  const out = [];
  let cur = null;
  for (const ln of changelog.split('\n')) {
    if (ln.startsWith('## ')) {
      cur = { heading: ln.slice(3).trim(), lines: [] };
      out.push(cur);
    } else if (cur) {
      cur.lines.push(ln);
    }
  }
  return out;
}

/** Lead paragraphs of the top-level `- ` entries in a section, in order. */
function entryLeads(lines) {
  const leads = [];
  let cur = null;
  for (const ln of lines) {
    if (ln.startsWith('- ')) {
      cur = [ln.slice(2)];
      leads.push(cur);
    } else if (cur && ln.trim() !== '' && !ln.startsWith('#') && !/^\s*[-*] /.test(ln)) {
      cur.push(ln.trim());
    } else {
      cur = null; // blank line, heading, or sub-bullet ends the lead paragraph
    }
  }
  return leads.map((l) => l.join(' '));
}

const VERSION = String.raw`\d+(?:\.\d+)+`;
const CLAIM_RE = new RegExp(
  String.raw`(?:→|->|\b(?:bumped|advanced|moved|updated|raised)\s+to)\s*(?:\*\*|\x60)*\s*v?(${VERSION})(?![\d.]*\d)`,
  'g',
);

function claimsIn(lead) {
  return [...lead.matchAll(CLAIM_RE)].map((m) => m[1]);
}

function isAbout(lead, platform) {
  return lead.replace(/^\*\*/, '').startsWith(platform);
}

/** Topmost claim-bearing entry for `platform` in a section, or null. */
function topClaim(section, platform) {
  for (const lead of entryLeads(section.lines)) {
    if (!isAbout(lead, platform)) continue;
    const claims = claimsIn(lead);
    if (claims.length > 0) return { lead, claims };
  }
  return null;
}

function main() {
  const changelog = readText('CHANGELOG.md');
  const pinFiles = {};
  for (const { file } of PINS) {
    if (!(file in pinFiles)) pinFiles[file] = parsePinFile(file);
  }
  if (changelog === null) return report();

  const all = sections(changelog);
  const unreleased = all.find((s) => /^\[Unreleased\]/i.test(s.heading));
  if (!unreleased) {
    fail('STRUCTURE', 'CHANGELOG.md has no `## [Unreleased]` section.');
    return report();
  }
  const newestReleased = all.find((s) => /^\[\d+\.\d+\.\d+[^\]]*\]/.test(s.heading));
  const scope = [unreleased, newestReleased].filter(Boolean);

  for (const pin of PINS) {
    const fields = pinFiles[pin.file];
    if (!fields) continue; // already reported
    const actual = fields[pin.field];
    if (actual === undefined) {
      fail('STRUCTURE', `${pin.file} has no \`${pin.field}\` field.`);
      continue;
    }
    let found = null;
    for (const section of scope) {
      const hit = topClaim(section, pin.platform);
      if (hit) {
        found = { ...hit, section: section.heading };
        break;
      }
    }
    if (!found) {
      fail(
        'STRUCTURE',
        `${pin.label} is ${actual}, but neither [Unreleased] nor the newest release section has a ` +
          `"${pin.platform} ..." entry claiming a version (e.g. "bumped to ${actual}" or "→ ${actual}").`,
      );
      continue;
    }
    if (!found.claims.includes(actual)) {
      fail(
        'MISMATCH',
        `${pin.label} is ${actual}, but the newest ${pin.platform} entry in [${found.section.replace(/^\[|\].*$/g, '')}] ` +
          `claims ${found.claims.join(', ')}: ${JSON.stringify(found.lead.slice(0, 160))}`,
      );
    }
  }
  return report();
}

function report() {
  if (problems.length > 0) {
    console.log('CHANGELOG.md does not describe the pinned versions:\n');
    for (const p of problems) console.log(`  ${p}`);
    console.log(
      '\nA pin may only move together with a changelog entry naming the exact new version. ' +
        'Update the entry (or add one) rather than the pin alone.',
    );
    process.exitCode = 1;
    return;
  }
  console.log(`Pinned versions are described in CHANGELOG.md (${PINS.map((p) => p.label).join(', ')}).`);
}

main();

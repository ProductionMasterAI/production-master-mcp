# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]
- **Cursor 3.11 (+2026-12-07 / desktop 3.34.14):** desktop pin **3.33.23 → 3.34.14** (download API 2026-12-13); `changelog_date` **2026-11-06 → 2026-12-07**; `cli_changelog_date` **2026-11-19 → 2026-12-05**. Feature pin **3.11**. Document **Multiplayer Agents** — register this server as team/environment MCP for shared-surface steering (personal MCP/skills no longer load). Cursor-only.
- **Investigation resources (2026-07-28 clients):** both transports now serve two read-only resource templates, `investigation://{investigationId}` (`application/json`: where the run stands plus its first page of event-log lines, the same JSON the hosted service's own MCP endpoint serves for that URI, except `consoleUrl`, which is always `null` here) and `investigation://{investigationId}/report` (`text/markdown`). Each read goes to the hosted service's public run reads with the caller's bearer, which must be a personal access token. A failed read is a JSON-RPC error carrying an `upstream_*` code, a missing run is a resource-not-found error, and a report not produced yet is `report_not_ready`, never empty contents. 2025-11-25 clients' `initialize` and `tools/list` are unchanged.

- **Claude Code target bumped to 2.1.358** (from 2.1.345) in `.claude-code-version`.
  The 2.1.346–2.1.358 releases were reviewed for compatibility only; this pin
  does not represent a live transport-validation run, and no server code changes
  were needed. Client-side fixes that help users of the Streamable HTTP
  transport, with no action here: tools are kept after a short network loss
  (2.1.348), Claude Code reconnects after a server restart, and a tool call no
  longer fails when only the notification stream dropped (2.1.353). Also
  reviewed, no action: permission rules on a single MCP tool parameter (2.1.352),
  the removed experimental XAA sign-in (2.1.352; this server uses bearer
  pass-through), and `mcp_tool` hook retries (2.1.354).

- **Claude Code target bumped to 2.1.345** (from 2.1.336) in `.claude-code-version`.
  The 2.1.337–2.1.345 releases were reviewed for compatibility only; this pin
  does not represent a live transport-validation run, and no server code
  changes were needed (neither transport, nor the served-skills surface,
  changes). Two client-side fixes that match this server's real usage are
  documented under [Connectivity](docs/user/troubleshooting.md#connectivity):
  **2.1.340**'s fix for MCP tools staying unavailable after a slow reply from
  a remote server (the Streamable HTTP transport's case), and **2.1.345**'s fix
  for "Prompt is too long" stalls when an MCP server's tools are too large for
  one request. Also reviewed, no action: 2.1.337 adds `built_in` to the MCP
  server details passed to hooks; 2.1.341 changes how MCP sign-in picks its
  local port (`--callback-port`) and stops repeat sign-in prompts for remote
  servers shared by several sessions (this server uses bearer pass-through, not
  MCP sign-in); 2.1.345 stops MCP servers being skipped for up to 15 minutes
  after settings are corrected and no longer ends an unrelated program when a
  local MCP server is stopped.

- **Served skills (2026-07-28 clients):** both transports now serve the hosted service's skills over the MCP Skills extension, fetched per request from `GET /v1/mcp/skills` with the caller's bearer, every file's `sha256`/size re-verified, cached per caller for at most `max-age` (revalidated with `ETag`). Failures surface as `upstream_*` errors on `skills/list`, never an empty list; 2025-11-25 clients' `initialize` and `tools/list` are unchanged. No skill text ships in this package.

- **MCP SDK v2:** `packages/mcp-server` moves from `@modelcontextprotocol/sdk` 1.32 to `@modelcontextprotocol/server` 2.5 (with `@modelcontextprotocol/node`); both transports now also serve `2026-07-28` clients, and the tool surface 2025-11-25 clients see is byte-for-byte unchanged (snapshot-tested over HTTP and stdio). An unknown tool name now fails as a JSON-RPC `-32602` error instead of an `isError` result, and `startStdioServer()` resolves to the SDK's stdio handle instead of an `McpServer`.

- **CI: pin/changelog agreement check.** `npm run lint` now runs `scripts/check-pin-changelog.mjs`, which fails unless the newest Claude Code entry (and the newest Cursor entry) in `[Unreleased]`, or the newest release section if `[Unreleased]` has none, names the exact version in `.claude-code-version` (and `.cursor-version`'s `desktop_cli`) as its bump target. A pin can no longer move without its changelog entry.

- **Cursor 3.11 (+2026-11-06 / desktop 3.33.23):** desktop pin **3.32.10 → 3.33.23** (download API 2026-12-06); CLI changelog still **2026-11-19**. Feature pin **3.11** / **2026-11-06**. Document **3.33** chat-import skip-on-timeout and Cloud Agent week-of-2026-11-09 controls (per-env MCP allowlists useful for MCP clients; Always create PRs; `network-info`; Slack MCP sign-in). Tool descriptions remain enriched for description search. Cursor-only.

- **Cursor 3.11 (+2026-11-06 / desktop 3.32.10):** desktop pin **3.31.15 → 3.32.10** (download API 2026-11-29); `cli_changelog_date` **2026-11-17 → 2026-11-19**. Feature pin **3.11** / **2026-11-06**. Document IDE notes through **3.31** (mcp.json file+line errors; fewer malformed MCP arg failures; cloud MCP allowlist blocked state) and CLI 2026-11-19. Tool descriptions remain enriched for description search. Cursor-only.


### Changed

- **Cursor 3.11 (+2026-11-06 / desktop 3.31.15):** desktop pin **3.30.14 → 3.31.15** (download API 2026-11-22); `cli_changelog_date` **2026-08-26 → 2026-11-17**. Feature pin **3.11** / **2026-11-06**. Document IDE notes through **3.30** (MCP tool-description search) and CLI through **2026-11-17**. Enrich MCP tool descriptions so Cursor 3.30+/CLI description search can match by intent. Cursor-only.
- **Claude Code target bumped to 2.1.336** (from 2.1.327) in `.claude-code-version`.
  The detailed release-by-release notes below cover 2.1.328–2.1.332.
  The 2.1.333–2.1.336 follow-up was reviewed for compatibility only; this
  pin does not represent a live transport-validation run. No server code
  changes were needed. Several documentation improvements were added to
  [Troubleshooting](docs/user/troubleshooting.md), each tied to this server's
  actual transport and usage surface rather than added speculatively.

  **Adopted:**

  - [Connectivity](docs/user/troubleshooting.md#connectivity) gains notes for:
    **2.1.328**'s drop-the-largest-result fix for "Prompt is too long"
    context-overflow dead-ends in some Claude Desktop sessions on third-party
    providers; **2.1.329**'s new "Server message" row in `/mcp` showing a
    refused HTTP connection's JSON-RPC error text; **2.1.329**'s automatic
    reconnect of HTTP MCP servers left on a stale protocol version, which used
    to stall a background task; **2.1.330**'s fix so a server declared by
    several subagents isn't shut down the moment the first one finishes
    (relevant given the existing 2.1.326 note that parallel `investigation.*`
    calls are an expected pattern); three **2.1.330** claude.ai connector
    URL-matching fixes (duplicate connectors at the same URL no longer
    merged to one, a false "not connected" when the connector's URL omits a
    query string the local config has, and `claude mcp remove` now pointing at
    `/mcp`/claude.ai for a connector entry instead of silently doing nothing);
    **2.1.330**'s background-session task-following fix, with its documented
    stdio/custom-header exception — relevant since stdio is one of this
    server's two transports; and **2.1.331**'s fix for an MCP tool call
    hanging up to 30 minutes on a malformed reply from a local or WebSocket
    server (this server's stdio transport is SDK-built and has no WebSocket
    transport, so not known to trigger it, but documented for anyone chasing
    an unexplained stdio hang).
  - [Transport mismatch](docs/user/troubleshooting.md#transport-mismatch)
    gains an eleventh "connected but no tools" case, for **2.1.329**: Claude
    is now told when a connected server's tools genuinely failed to load,
    instead of that being indistinguishable from a server with no tools. This
    server's own tool listing is unconditional (see
    [Commands](docs/user/reference/commands.md#tools)), so it was never
    actually the "no tools" case, but the distinction now surfaces a real
    problem instead of masking it.
  - A further Connectivity note for **2.1.331**: a Workflow agent's
    background shells and MCP connections are now cleaned up after it hands
    back its report. This server's HTTP transport was never at risk
    (stateless per request, closed on `res.close`, see the 2.1.283 note), so
    this targets a `production-master` stdio subprocess specifically.

  **Reviewed and not applicable:**

  - **2.1.328's `anyOf`/`oneOf`/`allOf`-rooted and invalid-input-schema
    MCP-tool-listing fixes, and 2.1.330's "JSON schema is invalid" /
    session-file-growth fix for sessions with many such tools.** Same
    boundary as the existing 2.1.326 schema note above: tool input schemas
    come from `@production-master/mcp-tool-contract`, reviewed and released
    independently of this repo, never redefined here. Worth tracking there,
    not here.
  - **2.1.329's fix for PDFs, images, and Office files sent as
    `application/octet-stream` being saved as `.bin`.** Every tool in
    `register-tools.ts` returns `{ type: 'text', ... }` JSON — this server
    has never returned binary content for the fix to apply to.
  - **2.1.330's fix to MCP resources from claude.ai connectors and plugin
    servers not being attached when @-mentioned.** Same bucket as the
    existing 2.1.281 "MCP Apps UI resources" exclusion: this server declares
    `capabilities: { tools: {} }` only (`http.ts` / `stdio.ts`) and registers
    no MCP resources, so there's nothing here to attach. Exposing resources
    would need a resource URI design and hosted-service API support.
  - **2.1.330's partial fix to Claude replying to its own commit-attribution
    reminder and ending a turn early, "where managed settings set the PR
    attribution line."** AGENTS.md requires the `Co-Authored-By` trailer on
    every commit (see
    [Branch & commit conventions](AGENTS.md#branch--commit-conventions)) —
    exactly the kind of managed attribution setting the quoted residual case
    names. Noted here since it's a contributor-workflow annoyance, not a
    tool/transport bug; no server-side surface to fix it on, and the upstream
    fix is already only partial.
  - **2.1.330's link-reference-definitions-dropped-by-an-HTML-comment fix for
    CLAUDE.md and memory files.** Checked directly: neither `CLAUDE.md` nor
    `AGENTS.md` here contains an HTML comment, so this never fired against
    this repo's own agent policy files.
  - **2.1.332's beta "skills from MCP servers"** (surfaced as `server:skill`
    in the `/` menu) **and the 2.1.332 malformed-task-handle fix raising the
    ID limit to 1,024 characters.** The skills beta needs protocol and SDK
    verification plus a hosted-service workflow decision; see [#89](https://github.com/ProductionMasterAI/production-master-mcp/issues/89).
    The task-handle fix is a no-op for a stateless server that issues no task
    handles of its own.
  - The remaining items across 2.1.328–2.1.332 (auto mode, Code Mode, and
    Bash/sandbox changes; Claude Desktop/Remote Control/VSCode/Claude
    Tag/Code Review/Cowork items; self-hosted-runner items; model-naming/
    billing/Fable items; plugin marketplace/hook/mod items; and terminal
    rendering, UI, dictation, and accessibility fixes) fall into the same
    excluded buckets as every prior bump: no sandboxed Bash tool, Code Mode,
    or auto-mode surface of this repo's own; no such integration of this
    repo's own; hard constraint 4 (GitHub-hosted CI only); hard constraint 5
    (no model-provider calls); no plugin manifest, hooks, mods, or subagents
    of this repo's own beyond the one 2.1.330 note above; and no terminal UI
    of this repo's own.

## [0.1.4] - 2026-11-22

### Security

- Require `@production-master/mcp-tool-contract ^0.2.0`. That release is zod-4-only (`zod ^4.6.6`), comes from production-master-service's zod 4 migration (service#1807), and was the first release published through npm trusted publishing. `tools/list` output is byte-identical to the 0.1.1-based server (20 tools). A refreshed lockfile also clears the 9 moderate dev-only `minimatch` advisories, so `npm audit` (full) reports 0.

## [0.1.3] - 2026-11-19

- **Codex 0.169.1:** pin-only bump in `.codex-version` (from 0.169.0). Tracks the release reviewed in Codex's published changelog (2026-11-17); not a live validation run against 0.169.1. Note for this server: since 0.169.0, headless `codex exec` does not load project config or MCP servers in an untrusted directory, even with workspace-write, so a headless run that needs this server must trust the project (`--trust`). `features.multi_agent` is deprecated in favour of `agents.enabled`. Local stdio MCP registration and device-code login unchanged. No server code or MCP schema change.
- **Cursor 3.11 (+2026-11-06 / desktop 3.30.14):** advance desktop pin **3.29.9 → 3.30.14** (download API 2026-11-15); feature pin remains **3.11** / **2026-11-06**. Voice Chat + Live Apps remain orthogonal to MCP transport (public API only). Desktop 3.30 fixes Agents Window usage panel / chat text-size / EOL nag — no MCP registration change. Cursor-only.

### Security

- Require `@production-master/mcp-tool-contract ^0.1.1` and drop the root `overrides: { zod }`.
  Contract 0.1.1 accepts `zod ^3.25.0 || ^4.6.6`, so npm dedupes it onto the server's zod 4.6.7
  without an override, and that now also holds for installs of the published
  `@production-master/mcp` package once it is released with this change (npm never applied the
  override there). Contract 0.1.1 also makes the generic evidence `payload` optional again, which
  undoes the one visible change from the zod 4 move below, and caps session-mint `scopes` at 2
  entries. Closes https://github.com/ProductionMasterAI/production-master-service/issues/1801.
- Move every copy of `zod` to 4.6.7 (GHSA-mrhx-c7xc-m3w5: memory exhaustion validating
  oversized collections; no 3.x fix exists). `@production-master/mcp-tool-contract@0.1.0` still
  declares `zod ^3`, so the root `package.json` gains `overrides: { zod: ^4.6.6 }` and
  `packages/mcp-server` declares `zod ^4.6.6`. One visible change: in `investigation.add_evidence`
  the generic evidence variant `{ type, payload }` now requires `payload` (zod 4 no longer treats
  a `z.unknown()` key as optional); the advertised tool schema says so too. Advertised schemas
  also drop `additionalProperties: false` (unknown keys are still stripped) and give integer
  fields `maximum: 2^53-1`. A test fails if any package resolves zod below 4.6.6 again.
  Scope: this fixes the repo and the Docker image (both install from this lockfile). npm
  ignores `overrides` outside the installing project's root, so users of the published
  `@production-master/mcp` package still get zod 3 under the contract until contract 0.1.1 ships
  (https://github.com/ProductionMasterAI/production-master-service/issues/1801).
- Bump transitive `hono` 4.13.13 → 4.13.19, `@hono/node-server` 2.1.1 → 2.1.9 and `body-parser`
  2.3.0 → 2.4.0 (lockfile only, all within existing ranges). Clears 8 Dependabot alerts:
  GHSA-27r3-jxmh-p828 (body-parser DoS via trailing bytes), GHSA-jpvv-r467-5p4w and
  GHSA-qv5m-9pm6-hqp3 (@hono/node-server path parsing, unhandled ECONNRESET), GHSA-3gg2-335m-rxc6,
  GHSA-46wx-v44x-9hh2, GHSA-4m76-xfj5-7975, GHSA-h7mg-cq63-vhpq, GHSA-4h7h-rv7c-7m2v (hono). The
  zod alert (GHSA-mrhx-c7xc-m3w5) stays open: its only fix is zod 4.6.6, a major upgrade.
- Bump transitive `proxy-addr` 2.0.7 → 2.0.8 (GHSA-jqcg-44mw-7w3h: IP spoofing via an
  IPv4-mapped IPv6 trust subnet).
- Bump `@modelcontextprotocol/sdk` 1.30.0 → 1.32.1 (GHSA-46jr-4wx8-v453, GHSA-rvq5-wwqv-78pq,
  GHSA-22jm-h49p-29qw, GHSA-6qxp-vccf-f47h, GHSA-6prh-2h8m-c8cw: unbounded request-body
  validation, bearer tokens accepted across services, task/session binding, and client-side
  OAuth and redirect handling).
- Bump transitive `fast-uri` 3.1.5 → 3.1.9 (GHSA-5jgf-p345-68v8, GHSA-f65p-4m7j-42xc,
  GHSA-fph4-wmhf-6fwf, GHSA-jqff-g426-hqxp, GHSA-qw65-cvwx-89v3, GHSA-hrr3-gc8f-f4qj: host
  confusion, SSRF and authority injection in URI normalization).
- Bump transitive `hono` 4.13.3 → 4.13.13 (GHSA-gqvv-2mrq-wpjv, GHSA-g6gw-c38x-mqfc,
  GHSA-crvj-82cr-hjcx, GHSA-hxh3-vqpv-xpqv, GHSA-5r4p-p66f-jhc7).
- Bump transitive `ip-address` 10.5.0 → 10.7.4 (GHSA-rpw4-54j3-4h4q, GHSA-2vr4-cq9g-pvrc,
  GHSA-j6r3-76f7-8jcv, GHSA-h3mg-xc3c-68pw, GHSA-rxp7-6hxx-x8q5: IPv6 classification and
  subnet checks, unbounded parse cost).
- Bump transitive `qs` 6.15.3 → 6.16.1 (GHSA-x5fp-wj9c-mxmx, GHSA-4mjr-xmp4-gh2g: array-limit
  bypass and denial of service).
- Bump the dev-only test toolchain: `vitest` 3.2.4 → 5.0.5 (drops the vulnerable `tinypool` and
  `@vitest/mocker` 3.x), `vite` 7.3.6 → 8.3.5, `postcss` 8.5.19 → 8.5.31, `nanoid` 3.3.16 → 3.3.20,
  `source-map-js` 1.2.1 → 1.2.2 and `brace-expansion` 5.0.9 → 5.0.12. Clears every `npm audit`
  finding including dev dependencies; the published package and runtime image are unchanged.

### Changed

- **Claude Code target bumped to 2.1.327** (from 2.1.322) in `.claude-code-version`. Covers
  the 2.1.323–2.1.327 delta (2.1.324 was not published; a gap at that number is expected,
  matching 2.1.308's, 2.1.313/2.1.315's, and 2.1.320's precedent). No compatibility break
  for this server's HTTP or stdio transport.

  - **2.1.326 fixes a tool argument matching a non-first branch of a root `anyOf`/`oneOf`
    schema being reshaped into the first branch's form before Claude Code sent it.**
    `investigation.add_evidence`'s `{ type, payload }` generic evidence variant (see the
    Security section above, where the zod 4 migration made `payload` required there) is
    exactly this shape. No server change — this server performs no argument coercion of
    its own; it validates whatever the client sends against the schema from
    `@production-master/mcp-tool-contract` and forwards it as-is. Documented as a new note
    in [Troubleshooting](docs/user/troubleshooting.md#connectivity).
  - **2.1.326 fixes two parallel MCP tool calls reading each other's saved result when both
    finished within the same millisecond** (anthropics/claude-code#105138). Relevant here
    because firing several `investigation.*` calls at once against the same session is an
    expected usage pattern; this server's own per-request statelessness (see the 2.1.283
    note below) was never the cause — this was purely client-side result bookkeeping. No
    server change. Documented as a new Connectivity note.
  - **2.1.327 extends the background-retry window for a dropped remote MCP connection (a
    VPN drop, a network change) from the shorter window the 2.1.243/2.1.273 fixes cover to
    about a day**, for servers reached by hostname over HTTPS — exactly this server's HTTP
    deployment shape (see [Deploy on Cloud Run](docs/deploy/cloud-run.md)). No server
    change; documented as a new Connectivity note.
  - **2.1.323's Code Mode addition, `plugin.json engines["claude-code"]`, and the
    `claude mcp add --scope project` top-level-`.mcp.json` fix are reviewed and not
    applicable:** this repo ships no `.claude-plugin/` manifest and no mod, and the
    documented `claude mcp add` commands in [Quick Start](docs/user/quick-start.md) never
    hand-edit `.mcp.json`'s top level.
  - **2.1.325's zstd-decoding security fix, MCP elicitation-cancellation fix, and
    MCP-OAuth-adjacent items are reviewed and not applicable:** this server sends no
    compressed response bodies of its own, never uses MCP elicitation (a stateless
    per-request relay with no interactive prompts — see `register-tools.ts` / `http.ts`),
    and uses pass-through bearer auth, never MCP OAuth (see
    [Auth failures](docs/user/troubleshooting.md#auth-failures)).

  **Reviewed and not applicable (the rest of 2.1.323/2.1.325/2.1.326/2.1.327):** auto mode
  and Bash/PowerShell sandbox changes (no sandboxed Bash tool of this repo's own), Claude
  Desktop/Remote Control/VSCode/Claude Tag/Code Review/Cowork items (no such integration of
  this repo's own), self-hosted-runner items (hard constraint 6 — GitHub-hosted CI only),
  Fable/billing/model-naming items (hard constraint 5 — no model-provider calls of its own),
  plugin marketplace/hook/skill-loading changes (no plugin manifest, hooks, or bundled
  skills of this repo's own — `.claude/skills/run-production-master-mcp` is a dev-time CI
  helper, not something this server ships to MCP clients), and terminal rendering, UI, and
  accessibility fixes (no terminal UI of this repo's own).
- **Claude Code target bumped to 2.1.322** (from 2.1.318) in `.claude-code-version`. Covers
  the 2.1.319–2.1.322 delta (2.1.320 was not published; a gap at that number is expected,
  matching 2.1.308's and 2.1.313/2.1.315's precedent). No compatibility break for this
  server's HTTP or stdio transport.

  - **2.1.319 fixes MCP servers on the older handshake failing to connect, or returning
    empty results, because Claude Code declared a protocol extension it only uses with
    newer servers.** This server's `initialize` handler answers every client proposal —
    legacy or `2026-07-28` — with whatever version its pinned SDK supports (see
    [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity) and the
    2.1.318 "seventh case" note), so it was never the server declining the extension; a
    client stuck proposing the legacy handshake (including one pinned there by the
    2.1.318 fast-exit fix) now connects cleanly either way. No server change; documented
    as an addendum to the existing seventh-case note.
  - **2.1.319 adds MCP tasks in the terminal** — background execution for long-running
    tool calls, with the result reported to Claude when it finishes
    (`CLAUDE_CODE_DISABLE_MCP_TASK_BACKGROUND` to opt out). This repo's own Troubleshooting
    doc already notes that some `investigation.*` calls legitimately run for minutes; having
    this server *declare* a call as a task (rather than relying on the client to background
    it implicitly) is a real adoption candidate, but it needs confirming whether the pinned
    `@modelcontextprotocol/sdk@1.32.1` (npm's latest is only a 1.32.2 patch, with no
    documented task-capability primitive) exposes any task API at all. Tracked in Future
    opportunities rather than implemented against an unconfirmed SDK surface.
  - **2.1.319 fixes `claude -p --resume` losing a deferred tool call when its MCP server is
    missing from the resumed config; the run now exits 1, keeps the call, and refuses
    later input** instead of silently dropping it. Relevant to CI/headless use of this
    server over stdio: a resumed `-p` run whose `.mcp.json`/`--mcp-config` entry for
    `production-master` was edited out or broken between the original run and the resume
    now fails loudly instead of continuing as if an outstanding `investigation.*` call had
    been answered. Added as a new Connectivity note.
  - **2.1.321 fixes an MCP server sometimes showing connected with no tools after it was
    reconnected, or the session's directory changed, while its tools were still loading** —
    added as a ninth "connected but no tools" case in Troubleshooting.
  - **2.1.321 fixes a project's MCP server disconnecting after the first message in a
    Claude Desktop Code tab session when the desktop app has an MCP server or extension of
    the same name.** Distinct from the 2.1.317 "eighth case" (a general Claude Desktop
    session disconnect): this one is specific to the Code tab and a same-name collision.
    Added as a tenth case.
  - **2.1.321 fixes context usage estimates overcounting tool definitions when exact token
    counts are unavailable.** This server contributes 20 fixed-description
    `investigation.*` tool definitions to a session's context (see the 2.1.306 note below);
    this purely improves the accuracy of what Claude Code reports back about that cost. No
    server change.
  - **2.1.321's MCP OAuth-redirect secret-leak fix and its `mcp_tool` PreToolUse-hook 16
    MiB-answer fix are both reviewed and not applicable:** this server uses pass-through
    bearer auth, never MCP OAuth (see [Auth failures](docs/user/troubleshooting.md#auth-failures));
    and that 16 MiB limit is on a *hook's own answer* intercepting a tool call, not on this
    server's tool-result payload size, which the hosted service — not this repo — controls.
  - **2.1.322's Vertex fast-mode addition is reviewed and not applicable** — this server
    makes no model-provider calls of its own (hard constraint 1).

  **Reviewed and not applicable (the rest of 2.1.319/2.1.321/2.1.322):** auto mode
  changes, `/claude-api` additions, feature-flag/env toggles, Claude apps gateway
  additions (spend tracking, `login_notice`, JSON logs, boot warnings), `/tasks`/`/loop`
  UI changes, diff/`HEAD`-file bugs, slash-command parsing, `/context` grid payload, NFS
  project listing, feedback-draft bugs, Bash deny/ask-rule and `cp`/`mv` path-check
  changes, subagent hand-back/hook/plugin-update/marketplace items (no subagents, hooks,
  or plugin manifest of this repo's own), self-hosted-runner items (hard constraint 4 —
  GitHub-hosted CI only), sandbox-escape and TLS/certificate fixes (no sandboxed Bash
  tool or TLS termination of this repo's own), Fable/model-naming/billing items (hard
  constraint 1), and every VSCode/Claude Tag/Code Review/Cowork/Remote Control item (no
  extension, Tag, Code Review, or Remote Control integration of this repo's own).
- **Claude Code target bumped to 2.1.318** (from 2.1.312) in `.claude-code-version`. Covers
  the 2.1.313–2.1.318 delta (2.1.313 and 2.1.315 were not published; a gap at those numbers
  is expected, matching 2.1.308's precedent). No compatibility break for this server's HTTP
  or stdio transport. Three items interact with this server's documented stdio/headersHelper
  surface closely enough to need a documentation update (no server code change — this server
  makes no handshake, env-passthrough, or admission decision of its own either way):

  - **2.1.318 fixes stdio MCP servers being re-probed for their protocol version on every
    start, and as part of that fix now pins a server that exits in under 3 seconds for its
    own reason to the legacy MCP handshake for 7 days.** This server's documented stdio
    behavior — a missing `PM_SESSION_JWT` exits immediately with an error rather than
    failing on the first tool call, see
    [Commands → Configuration](docs/user/reference/commands.md#configuration) — is exactly
    the kind of fast self-exit this targets. It is harmless here either way: this server's
    `initialize` handler answers every client proposal with the one protocol version its
    pinned SDK supports regardless of whether the client proposes the legacy or the
    2026-07-28 shape (see the 2.1.292/2.1.295/2.1.299 note in
    [Troubleshooting → Transport mismatch](docs/user/troubleshooting.md#transport-mismatch)),
    so a client pinned to the legacy proposal for a week gets the same answer as one that isn't. Net
    effect for an operator who fixes a missing-token misconfiguration: fewer repeated
    version probes afterward, not a new failure mode. Documented as a seventh
    "connected but no tools" case in Troubleshooting so it isn't mistaken for one.
  - **2.1.317 fixes project and local MCP servers disconnecting after the first turn in
    some Claude Desktop sessions.** This server is exactly a project/local entry when run
    over stdio from Claude Desktop. Purely client-side; documented as an eighth
    "connected but no tools" case in Troubleshooting with "update Claude Desktop" as the
    only remedy.
  - **2.1.316 fixes a plugin-distributed MCP `headersHelper` script receiving a corrupted
    `CLAUDE_PLUGIN_ROOT` and server URL when a credential-named environment variable (one
    whose name contains something like `TOKEN` or `KEY`) was set to a switch value such as
    `1`.** This repo ships no `.claude-plugin/` manifest and the documented `headersHelper`
    and `managedMcpServers` setups in
    [Quick Start](docs/user/quick-start.md#option-a--connect-over-http-post-mcp) are both
    plain `.mcp.json`/gateway-pushed entries, not plugin-bundled ones — so this bug doesn't
    reach a `production-master` entry set up either documented way. Noted in Quick Start
    only as a caution for an organization that chooses to wrap this server's config in its
    own internal plugin for distribution.

  **Reviewed and not applicable:** 2.1.314's `permissions.blockWritesOutsideWorkingDirectories`,
  Claude apps gateway `groups`/`guardrail_trace` upstream additions, and VS Code/Claude
  Desktop idle compaction (no writes, gateway config, or conversation state of this
  server's own); 2.1.317's account-email network-send check, Agent SDK `onFailure: "block"`
  hook callbacks, and the Claude apps gateway cost-report API (no shell/web tool call, SDK
  hook, or gateway of this server's own to affect); 2.1.318's mod-opt-in record, `mantle`
  upstream `assume_role`, and the `$.model.fork` `effort` option (no mod, gateway upstream,
  or model call of this server's own — hard constraint 1).
- **Codex 0.166.0:** pin-only bump in `.codex-version` (from 0.165.0). This tracks the release reviewed in Codex's published changelog (2026-10-29); it is not a live validation run against 0.166.0. New host features (`codex doctor --network-only`, `codex queue --resume`, transcript keyboard selection) need no change here. Local stdio MCP registration and device-code login unchanged. No server code or MCP schema change.
- **Cursor 3.11 (+2026-10-20 / desktop 3.27.22):** advance pins; document Agent SDK GA as orthogonal to MCP transport (public API only). Cursor-only.
- **Codex 0.164.0:** pin-only bump in `.codex-version`. Native `/presets`, inline `/model` and `/permissions`, enterprise MCP account-grant/OAuth and credential masking, session compaction/recovery, Windows proxy authentication, and macOS sandbox path protections. Local stdio MCP registration and device-code login unchanged. No server code or MCP schema change.
- **Cursor 3.11 (+2026-10-16 / desktop 3.27.12):** bump desktop CLI pin **3.25.9 → 3.27.12** (stable download API 2026-10-23). Feature pin remains **3.11** / **2026-10-16**. Document IDE **3.26**/**3.27** notes in Quick Start (resumable agents; sticky Always Run; `parent_agent_id` on subagent hooks; Mermaid preview). No server code or MCP schema change. Cursor-only; other platform nightlies untouched.
- **Claude Code target bumped to 2.1.312** (from 2.1.307) in `.claude-code-version`. Covers
  the 2.1.308–2.1.312 delta (2.1.308 shipped bug fixes and reliability improvements only,
  with no itemized entries). This run's installed `claude` CLI reports `2.1.316`, ahead of
  the changelog's newest published entry (2.1.312, dated 2026-10-27); the pin tracks the
  changelog, not the local binary — a future pass should re-review 2.1.313–2.1.316 once
  those are published. No compatibility break for this server's HTTP or stdio transport,
  and nothing in this delta is adopted — this server's Streamable HTTP transport is exactly
  the surface the 2.1.307 double-dispatch fix (above) already covers; nothing in
  2.1.308–2.1.312 touches MCP transport behavior again.

  **Reviewed and not applicable:**

  - **2.1.307's Code Review subscription controls (`@claude review stop`/`off`/`pause`),
    the `claude_code.safety_event` OpenTelemetry event, VSCode-extension TLS/certificate
    handling, a WebSearch-budget notice wording tweak, an `axScreenReader` settings-tier
    restriction, self-hosted-runner changes, and fork subagents launched together now each
    knowing which launch is their own** — this server is reached purely as an MCP
    server (HTTP or stdio) from a caller's own Claude Code session; it is never the VS
    Code extension, configures no OpenTelemetry exporter or Claude-apps-gateway of its
    own, runs no CI on a self-hosted runner (hard constraint 6), and spawns no subagents
    of its own.
  - **2.1.309's worktree-create change that no longer fetches on demand** — this repo's
    own contributor workflow is branch-per-change off `main` (see
    [AGENTS.md → Branch & commit conventions](AGENTS.md#branch--commit-conventions)),
    never `claude agents` teleport/worktrees.
  - **2.1.310's `Monitor` tool provider expansion** — this server uses no `Monitor` watch
    or `Workflow` tool script of its own.
  - **2.1.311's one-way `/compact`-disable setting and output-format control-character
    escaping** — session-level client behavior with no `.claude/settings.json` field or
    scripted `--output-format` parsing of this repo's own to affect; both benefit any
    caller's session automatically with no change here.
  - **2.1.311's dropped `-1m` model-name-suffix convention** — this server makes no model
    calls of its own (hard constraint 5) — no model name of this repo's own to rename.
  - **2.1.312's lower-bound fix to subagent `autoCompactWindow` and the per-event
    hook-concurrency cap raised from 12 to 24** — this server defines no subagents or
    hooks of its own.
- **Claude Code target bumped to 2.1.306** (from 2.1.300) in `.claude-code-version`. Covers
  the 2.1.301–2.1.306 delta, reviewed one release at a time. 2.1.301 and 2.1.302 shipped
  together; 2.1.303 published bug fixes and reliability improvements only, with no
  itemized entries. No compatibility break for this repo. One documentation improvement
  adopted directly to this server's own MCP transport surface, one existing managed-settings
  note extended, and one headless-reliability item documented for operators running many
  MCP servers alongside this one.

  **Adopted (2.1.301/2.1.302):**

  - [Troubleshooting → Transport mismatch](docs/user/troubleshooting.md#transport-mismatch)
    records that the 2.1.302 empty-tool bug does not apply here. It fires only when a
    server negotiates `2026-07-28` and omits `resultType`, `ttlMs`, or `cacheScope`.
    This server's SDK (`@modelcontextprotocol/sdk@1.32.1`) answers that proposal with
    `2025-11-25`, so a stdio connection with no tools has one of the earlier causes.

  **Adopted (2.1.306):**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity) gains a note:
    when an API request fails in a session with many MCP tools, 2.1.306 no longer
    replaces that real error with "prompt is too long" or starts an unneeded compaction.
    This is not tool-description overflow, and it is not limited to headless or SDK
    sessions. This server registers 20 `investigation.*` tools
    ([`register-tools.ts`](packages/mcp-server/src/register-tools.ts)); their count and
    description lengths are unchanged.

  **Reviewed and extended:**

  - The existing 2.1.259 note on `allowedMcpServers` vs. `managedMcpServers` scope
    ([Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity)) is extended
    for 2.1.305: `allowedMcpServers` no longer filters a `managed-mcp.json` stdio server
    whose `${VAR}` expansion appears only in `env`. An omitted entry now loads;
    `deniedMcpServers` is what blocks it. This is not a 2.1.301/2.1.302 matching change,
    and this server still makes no admission decision of its own.

  **Reviewed and not applicable:**

  - **2.1.301/2.1.302's `.catch` on a mod hook now running only on throw or timeout,
    `$.env.set` resolving `{}`/`{ deny }`, the 12-concurrent-hook-per-event cap, fork subagents
    defaulting on, subagents always backgrounding in Desktop/VS Code, a mod's `tool.check`
    event gaining `decider`/`isReadOnly`, the 1,024-hooks/16,384-character skill-source cap,
    and `sandbox.allowNestedUserNamespaces`** — no hooks, mods, subagents, or sandbox
    configuration of this server's own (hard constraint 5 — this is a protocol boundary, not
    an agent).
  - **2.1.301/2.1.302's `-p`/SDK sessions starting in `default` permission mode on
    third-party integrations or with telemetry off** — this repo makes no model calls and
    sets no Claude Code permission mode of its own.
  - **2.1.304's `/auto-mode-setup`, `/claude-api managed-agents-secure`, and tool search on
    by default behind a custom `ANTHROPIC_BASE_URL`** — no Claude apps gateway or custom base
    URL of this repo's own, and this server's 20-tool surface is small and always fully
    listed regardless of tool-search defaults (see [Commands](docs/user/reference/commands.md#tools)).
  - **2.1.305's `CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS` and the `/artifacts`
    delete-confirmation keybinding change** — no retry-watchdog or Artifact-tool surface of
    this repo's own.
  - **2.1.306's `claude -p` cloud-session "Not logged in" false-error fix** — host-side cloud
    session authentication, unrelated to this server's own opaque bearer pass-through.
  - **2.1.301/2.1.302's `Input`'s new `rows` option and hook `ask` prompts now naming the
    plugin that raised them** — host-side UI and hooks/plugin surface; no hooks or plugin
    manifest here.

## [0.1.2] - 2026-10-20

### Added

- **Run the HTTP server on Google Cloud Run.** New guide
  [Deploy on Cloud Run](docs/deploy/cloud-run.md) and example manifest
  [`deploy/cloud-run/service.yaml`](deploy/cloud-run/service.yaml): deploy the published
  `ghcr.io/productionmasterai/production-master-mcp` image through an Artifact Registry
  remote repository (recommended), straight from ghcr.io, or from your own Cloud Build;
  scale-to-zero, concurrency, `/health` startup and liveness probes, and how the
  pass-through bearer combines with Cloud Run IAM (`X-Serverless-Authorization`) and a
  client-side token kept in Secret Manager.
- **The HTTP transport honours `PORT`.** `production-master-mcp --http` now listens on
  `PM_MCP_HTTP_PORT`, else `PORT` (set by Cloud Run and similar platforms), else `3000`, and
  binds `0.0.0.0` explicitly. Both port variables must be plain digits naming a port from 1
  to 65535 (an empty value counts as unset); anything else, such as `8080junk`, `8080.5` or
  ` 8080`, fails at startup naming the variable instead of being read as 8080.

### Changed

- **Cursor target advanced to 3.11 (+2026-10-16 / desktop 3.25.9)** (from 3.11 +2026-09-10 /
  desktop 3.21.13) in `.cursor-version`: `changelog_date` 2026-09-10 → 2026-10-16 and
  `desktop_cli` 3.21.13 → 3.25.9. The public feature pin stays 3.11 and `cli_changelog_date`
  stays 2026-08-26. The Cursor pin references in [Quick start](docs/user/quick-start.md) are
  updated to match, and its working tips gain the date-only changelog items through
  2026-10-16 — Remote Control for local agents (2026-10-06), Origin App Marketplace
  (2026-10-13), Cloud Agent canvases and the Environments API beta (2026-10-16) — plus a
  desktop 3.25.9 note: add this server to the team/org MCP allowlist, prefer service tokens
  for Cloud Agent / Automation clients that call the hosted service, and Security Review +
  Rollouts (2026-09-23). No server code or MCP schema change. Cursor-only; other platform
  pins untouched.

- **Codex target bumped to 0.163.0** (from 0.155.1) in `.codex-version`. Pin-only
  advancement: no server code, MCP tool schema, or documented `.codex/config.toml` stdio
  registration changes with it, and the pass-through-auth design is unaffected.

- **Claude Code target bumped to 2.1.300** (from 2.1.293) in `.claude-code-version`. Covers
  the 2.1.294–2.1.300 delta, reviewed one release at a time with nothing skipped. There is no
  published 2.1.297 or 2.1.298 — the official changelog jumps 2.1.296 → 2.1.299 — the same kind
  of gap already recorded for 2.1.279, so the real review is 2.1.294–2.1.296 and 2.1.299–2.1.300.
  No compatibility break for this repo. Six documentation improvements adopted (below); the
  most significant completes a rollout already partly documented here: Claude Code's default
  MCP protocol-version negotiation moves to `2026-07-28` on every remaining client path (it
  already had for local stdio, 2.1.292).

  **Adopted (2.1.295, 2.1.299, 2.1.300):**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity): the existing
    2.1.292 stdio note is extended to also cover **2.1.295** (claude.ai connectors) and
    **2.1.299** (cloud sessions and Remote Control) defaulting to MCP protocol version
    `2026-07-28` — these three releases complete the rollout across every Claude Code MCP
    client path this server can be reached through. Re-verified directly against this
    server's pinned SDK rather than assumed from the stdio case: protocol-version negotiation
    lives in the shared `Server`/`McpServer` `initialize` handler
    (`@modelcontextprotocol/sdk` `dist/esm/server/index.js`), used identically regardless of
    which transport (`http.ts` or `stdio.ts`) connects it, and `types.js` still pins
    `LATEST_PROTOCOL_VERSION = '2025-11-25'` in the installed `1.30.0`. An unrecognized
    requested version is answered with that newest supported version instead of failing the
    handshake, and a well-behaved client accepts the answer — so nothing breaks on any of the
    three paths, by the same mechanism already documented for stdio.
  - The same section gains a note for **2.1.295**: "a server's error reply happening to
    contain a network error name could get a remote MCP connection dropped." This server's
    `upstream_unreachable` failure embeds exactly that shape — a short network-error code
    inside an ordinary tool-result message (`describeTransportError` in `upstream.ts`
    produces text like `could not reach the Production Master API (ECONNREFUSED)`), which is
    an upstream-outage *tool result*, never a transport-level failure. Documented so that
    message isn't mistaken on an older client for the MCP connection itself flapping.
  - The same section gains a note for **2.1.295**: Claude is now told when you stop a
    long-running MCP tool call from the tasks panel or a connected client, instead of being
    left unaware the call was cancelled. Relevant since an `investigation.*` call over this
    server's Streamable HTTP transport can legitimately run long (see the existing 2.1.274
    long-call note just above it).
  - The same section gains a note for **2.1.299**: MCP tool calls in headless/SDK sessions
    sometimes failing, or running twice, when a background reconnect closed the connection
    they were running on. Worth calling out specifically here because this server's mutating
    tools already accept an `Idempotency-Key` for exactly this class of risk
    (`ToolCallContext.idempotencyKey`, forwarded by `routeInvestigationTool` in
    `tool-router/index.ts`) — the client-side fix and the server's own idempotency support
    now defend the same failure mode from both ends.
  - The same section gains a note for **2.1.300**: a server that never properly ends the HTTP
    body of its reply to a notification could hang a connection for 30 seconds before failing
    it. This server's Streamable HTTP transport (`http.ts`) is built on the official SDK's
    `StreamableHTTPServerTransport`, which already ends every response correctly, so this was
    a client-side hang on a bug this server could never trigger — documented so an occasional
    30-second HTTP stall on an older client isn't misdiagnosed as a server defect.
  - [Troubleshooting → Transport mismatch](docs/user/troubleshooting.md#transport-mismatch)
    gains a sixth "connected but no tools" case, for **2.1.300**: Claude not being told about
    an MCP server's tools and instructions until its *next* tool call, when the server
    finished connecting right after a compaction. Same bucket as the existing mid-turn
    (2.1.224), mid-listing-disconnect (2.1.259), and claude.ai-connector-cache (2.1.286)
    cases above it — this one specific to a reconnect landing right after a compaction.

  **Reviewed and not applicable:**

  - **2.1.294's two hook-judging fixes** (`prompt`/`agent` hooks written as instructions
    wrongly allowing what they should block; improved Stop/SubagentStop prompt-hook
    judging) — no hooks are configured in `.claude/settings.json`.
  - **2.1.295's `onFailure: "block"` for command/HTTP hooks, `$.ui.notify` and `Button`
    children for mods, the plugin-validate hooks-module error detail, and the long list of
    plugin/mod/marketplace fixes** — no hooks, no mod, no `.claude-plugin/` manifest (the
    same reasoning recorded for every prior release).
  - **2.1.295's WebSocket (`ws`) MCP server 16 MiB message cap** — this server implements
    Streamable HTTP and stdio only (no `ws` transport, per AD-23).
  - **2.1.295's MCP-tool-description-via-tool-search cut, raised 2,048 → 16,384 characters,
    and 2.1.296's default MCP tool-description/server-instructions cap, raised 2,048 → 4,096
    characters** — same bucket as 2.1.280's `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH`: this
    server's descriptions remain the short generic `Production Master investigation tool:
    <name>` string and its `McpServer` construction (`http.ts` / `stdio.ts`) sets no
    `instructions` field, so nothing here was ever truncated by any of the three caps. Folded
    into the existing "richer per-tool descriptions" future opportunity below, with the new
    numbers.
  - **2.1.295's pagination-cursor-repeated-20-times fix and the CSS/JS/XML/font
    file-extension fix for MCP tool results** — this server has no resources or paginated
    listings, and every tool returns `{ type: 'text', ... }` (JSON-stringified data), never a
    file or image result.
  - **2.1.296's `.mcp.json`/plugin-MCP-server-switched-off-for-folder fix, the "cloud
    sessions suggesting `/mcp`/`claude mcp` when a server needs auth" fix, and
    `CLAUDE_CODE_RESUME_INTERRUPTED_TURN` re-running a finished turn after a restart** — this
    repo ships no `.mcp.json` and no plugin; this server's auth is opaque pass-through with
    no sign-in state of its own to prompt about; and the resume behavior is generic to any
    MCP tool result ending a turn, not something this server's transports do differently.
  - **2.1.299's MCP allow-rule scoping fix** (`mcp__a` no longer matching a server named
    `a__b`/`a_`) **and the matching agent `tools:` list change** — checked directly: this
    server's name, `production-master`, contains no double underscore, and neither
    [Quick Start](docs/user/quick-start.md) nor any other doc here shows a permission-rule or
    agent `tools:` example for it, so there was never a collision for this fix to matter to.
  - **2.1.299's uncapped tool descriptions/instructions for Anthropic's own
    `api.anthropic.com` MCP servers, the `UserPromptSubmit`-before-skill-expansion change,
    the deny/ask-rule double-underscore fix, and the remaining plugin/mod/workflow items** —
    none apply: this isn't an Anthropic first-party server, no hooks are configured, and (as
    above) the server name has no double underscore.
  - **2.1.300's MCP-server-added-before-policy-check fix and the `claude mcp
    list`/`get`/subagent-server policy-block fix** — this repo documents no managed/
    enterprise MCP policy of its own for either to interact with.
  - **2.1.300's `constructor`/`toString`-named-server permission fix** — this server is named
    `production-master`, not either reserved name.
  - The remaining items across 2.1.294–2.1.300 (virtualText mod decorations, `agent.spawn`
    prompt/model rewriting, the `prompt.change` mod hook, OTel GenAI span attributes,
    `/advisor` on AWS, `updatedInput` hook-input validation, Cowork cloud-session
    `PermissionRequest`/`setMode` changes, `$.http.fetch` body-limit edge cases, and VS
    Code/Slack/TUI items) fall into the same excluded buckets as every prior bump: no
    model-provider SDK (hard constraint 1), no mod or plugin, no hooks, no self-hosted
    runners (hard constraint 4), or host-side session/UI internals with no MCP transport,
    registration, tool-description, or auth surface this server or its docs touch.

- **Claude Code target bumped to 2.1.293** (from 2.1.286) in `.claude-code-version`. Covers
  the 2.1.287–2.1.293 delta, reviewed one release at a time with nothing skipped. No
  compatibility break for this repo; 2.1.289–2.1.291 have nothing MCP-relevant for this repo
  at all. Two documentation improvements adopted (below), each tied to this server's actual
  transport surface rather than added speculatively.

  **Adopted (2.1.292–2.1.293):**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity) gains a note
    for **2.1.292**: a local stdio connection to this server now negotiates MCP protocol
    version `2026-07-28` by default. The server's pinned SDK doesn't need to recognize that
    version for the handshake to succeed — an unsupported requested version makes the SDK
    answer with the newest version it does support instead, and a well-behaved client accepts
    that answer rather than failing the connection, which is exactly what happens here.
    Nothing to configure server-side; `MCP_PROTOCOL_NEGOTIATION=legacy` (already documented
    for 2.1.274) remains the client-side escape hatch if ever needed.
  - The same section gains a note for **2.1.293**: a long-lived Claude Code session connected
    to this server's Streamable HTTP transport could leak memory client-side over time; fixed
    in 2.1.293. This server's own HTTP handling is already stateless per request (the
    2.1.283 404-resilience note above), so there was never anything server-side accumulating
    — this was purely the client's own connection bookkeeping.

  **Reviewed and not applicable:**

  - **MCP tool names over 128 characters broke every request (2.1.292).** Checked directly:
    this server's 20 tools register under short contract names (`investigation.*`, up to 35
    characters, via `wireToolName` in `register-tools.ts`), and the longest full
    client-facing name Claude Code constructs from that
    (`mcp__production-master__investigation.invalidate_hypothesis`) is 59 characters — well
    clear of the 128-character limit this release fixed. Nothing here was ever at risk, but
    worth confirming explicitly given this release's severity.
  - **`CLAUDE_CODE_DISABLE_STRUCTURED_OUTPUTS` (2.1.288).** Every tool in
    `register-tools.ts` returns `{ content: [{ type: 'text', ... }] }` only — this server has
    never emitted MCP structured tool output (`structuredContent`), so there is nothing for
    this flag to disable.
  - **MCP server URL prompts/elicitation now wait for "I'm done, continue", plus a new
    `"bareElicitationCapability": true` config knob (2.1.287).** This server declares
    `capabilities: { tools: {} }` only (`http.ts` / `stdio.ts`) and never sends an MCP
    elicitation request, so neither change has anything to apply to today. Tracked as part of
    the existing "MCP URL-mode elicitation for login" future opportunity below, not adopted.
  - **`alwaysLoad: false` now defers *all* of a server's tools behind tool search, even ones
    individually marked `_meta['anthropic/alwaysLoad']` (2.1.287).** This sharpens, but
    doesn't change the status of, the existing "per-tool `alwaysLoad`" future opportunity
    below: it's a client-side config-precedence clarification with no server action needed,
    since this repo's own [Quick Start](docs/user/quick-start.md) examples never set
    `alwaysLoad` either way.
  - **Claude Mods, the built-in "You should know" mod, and the mod-hook/mod-API additions
    across 2.1.287–2.1.290** (`$.ui.selection()`, `agent.spawn`, `prompt.autocomplete`,
    `isDeferred` on `$.tool.register`, plugin-hook typings, etc.). This repo ships no
    `.claude-plugin/` manifest and no mod — same reasoning already recorded for every prior
    plugin-hook item.
  - **2.1.289, 2.1.290, and 2.1.291 have no further MCP-relevant entry for this repo**:
    2.1.289 is plugin/mod-only fixes, 2.1.290 is mod-hook additions plus a self-hosted-runner
    (`--environment`) change and a `WebFetch` truncation fix, and 2.1.291 is two unrelated
    regression fixes (cloud-session permission-prompt answers, lost final messages on quit).
  - The remaining items across this range (Claude Haiku 5.5 / Sonnet default-context changes,
    `effort` on the Agent tool, `--marketplace` for `claude plugin install`, scheduled-task
    and cloud-session reliability fixes, sandbox/security hardening, `claude attach`/`claude
    logs` CLI additions, `/model` and dialog-timeout bug fixes) fall into the same excluded
    buckets as every prior bump: no model-provider SDK (hard constraint 1), no self-hosted
    runners (hard constraint 4), or host-side session/UI/mod internals with no MCP transport,
    registration, tool-description, or auth surface this server or its docs touch.

- **Claude Code target bumped to 2.1.286** (from 2.1.281) in `.claude-code-version`. Covers
  the 2.1.282–2.1.286 delta. No compatibility break for this repo — 2.1.282 has nothing
  MCP-relevant at all (confirmed below); the rest is a documentation-only advancement pass
  covering six adopted troubleshooting notes and two new future opportunities.

  **Adopted (2.1.283–2.1.286), each tied to this server's actual transport surface:**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity) gains a note
    for **2.1.283**: a brief 404 from this server during a rolling deploy — exactly the shape
    a fronting proxy or a replacement replica can produce, since `http.ts` builds a fresh
    stateless `McpServer` per request — used to leave the client treating the connection as
    permanently broken for the rest of the session even after the deploy finished; fixed in
    2.1.283.
  - The same section gains a note for **2.1.283**: a `production-master-mcp` stdio subprocess
    could be left running if the client session ended while it was still starting; purely a
    client process-lifecycle fix, nothing for the server's stdio loop to change.
  - A note for **2.1.284**: a `production-master` tool call made in the first moment after a
    session resume, before the reconnect had finished, could fail with "No such tool
    available" instead of waiting; on 2.1.284+ it waits up to 10 seconds for the server.
  - [Troubleshooting → Transport mismatch](docs/user/troubleshooting.md#transport-mismatch)
    gains a note for **2.1.285**: `claude mcp get production-master` showed no Type, Command,
    Args, or Environment for a *hand-edited* stdio entry missing the `type` field (an entry
    added via `claude mcp add`, as in Quick Start, was never affected); fixed in 2.1.285.
  - The same section gains a fifth "connected but no tools" case for **2.1.286**: a
    claude.ai connector to this server could cache an empty tool list for up to a day after
    one handshake briefly used the older MCP protocol version, even though a fresh connection
    listed the full `investigation.*` set normally; fixed in 2.1.286.
  - [Troubleshooting → Still stuck?](docs/user/troubleshooting.md#still-stuck) gains a note
    for **2.1.286**: two more gaps in Claude Code's own error-message redaction are closed — a
    credential value showing unredacted when "Bearer" or "Basic" preceded its key name in
    non-standard text, and a percent-encoded bearer token being only partly masked. Both are
    client-side; this server's own `scrubToken` (`upstream.ts`) never depended on either shape
    and has redacted the full token since it was written.

  **Reviewed and not applicable:**

  - **2.1.282** has no MCP-relevant entry for this repo at all: the only two MCP-adjacent
    lines are the `anthropic-skills`/`claude-ai` server-name reservation (this server is named
    `production-master`, not either reserved name) and an unrelated `/mcp` list-scrollbar
    width fix.
  - **MCP progress notifications no longer discarded when a long-running call moves to the
    background (2.1.283).** This server doesn't send MCP progress notifications today — see
    Future opportunities below; nothing here for the fix itself to change.
  - **MCP tool results with images now also saved to a file (2.1.283).** Every tool in
    `register-tools.ts` returns `{ type: 'text', ... }` only (JSON-stringified upstream data);
    the server never returns image content, so there's nothing for this to apply to.
  - **Elicitation/ElicitationResult hook `{"decision":"block"}` now declines the MCP
    elicitation (2.1.284).** This server declares `capabilities: { tools: {} }` only
    (`http.ts` / `stdio.ts`) and never sends an MCP elicitation request, so there is no
    elicitation here for a hook to block.
  - **`/mcp reconnect all` and the managed-settings plugin-only `claude mcp add` refusal
    (2.1.284)** are host CLI/enterprise-policy features with no server-side surface; this repo
    ships no plugin and sets no managed MCP policy of its own.
  - **`claude mcp list` now lists WebSocket (`ws`) MCP servers (2.1.285).** This server
    implements Streamable HTTP and stdio only, per AD-23; it has no `ws` transport for this
    listing change to surface, and adding one would be a transport decision needing the same
    deliberate, non-nightly judgment call as the 2.1.280 tool-description-cap item before it.
  - **`claude mcp get` now hides stdio command/args/env for plugin-provided servers
    (2.1.285).** This repo ships no `.claude-plugin/` manifest (same reasoning already
    recorded for 2.1.269/2.1.273/2.1.275/2.1.281); `production-master` is always a plain
    settings-file entry, never plugin-provided, so nothing here is hidden that wasn't already
    shown.
  - **Headless "MCP servers require authentication" reminder repeating after re-auth, and
    `/usage` not crediting an in-flight-connect MCP server for a call (both 2.1.286).** Both
    presuppose an MCP server with its own sign-in/auth state to re-authenticate or a
    connect-window usage edge to misattribute; this server's auth is opaque pass-through
    bearer with no sign-in state of its own (same reasoning as the 2.1.271/2.1.273 MCP-OAuth
    exclusions), and a billing-accuracy nuance on the client's usage meter has no bearing on
    whether a `production-master` tool call itself succeeds.
  - **`--bare` now connects only the MCP servers named on the command line (2.1.286).** A
    `--bare` invocation is the caller's own choice of which servers to name; nothing for this
    server's registration or docs to change either way.
  - The remaining 2.1.282–2.1.286 items (Claude Sonnet 5.5 default, resume/prompt-cache and
    stream/proxy reliability fixes, sandbox and permission-rule hardening, `/doctor
    prompt-audit`, self-hosted-runner git lifecycle changes, TUI/vim/list/keybinding fixes,
    Windows, VS Code, Claude Code on the web, Claude Tag, and Code Review items) fall into the
    same excluded buckets as every prior bump: no model-provider SDK (hard constraint 1), no
    self-hosted runners (hard constraint 4), or host-side session/UI/cloud internals with no
    MCP transport, registration, tool-description, or auth surface here.

- **Claude Code target bumped to 2.1.281** (from 2.1.278) in `.claude-code-version`. There is
  no published 2.1.279 (2.1.278 → 2.1.280 is the whole delta), so the real review is the
  2.1.280 and 2.1.281 release notes. No compatibility break for this repo. One small
  documentation improvement adopted (below); everything else reviewed and not applicable.

  **Adopted (2.1.281):**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity) gains a note
    covering three 2.1.281 MCP-client fixes that a `production-master` user can actually hit:
    the same server no longer connects twice when a plugin or claude.ai connector and a
    configured entry spell its URL differently (host letter case, default port, trailing
    slash), the prompt cache is no longer lost when an MCP server disconnects or is still
    reconnecting mid-conversation with tool search off (proxy/gateway), and
    `MCP_CONNECTION_NONBLOCKING=0` now honors `MCP_CONNECT_TIMEOUT_MS` for claude.ai
    connectors. All client-side; server transport, tools, and error codes unchanged.

  **Reviewed and not applicable (2.1.281), grouped by why:**

  - **MCP URL-mode elicitation on 2026-07-28 protocol connections.** Considered as a
    replacement for pass-through bearer tokens and not adopted: it would need this server to
    run or broker a browser login and hold the resulting credentials, which contradicts
    AGENTS.md's opaque pass-through design and hard constraints 3 and 5 (never store or log
    tokens, no secrets), and the hosted service's auth is the boundary's decision, not this
    repo's. Recorded as a future opportunity below.
  - **`claude plugin validate` MCP checks (silently dropped `.mcp.json` entries, undeclared
    `${user_config.*}`, insecure URLs) and the unquoted `${CLAUDE_PLUGIN_ROOT}` hook warning.**
    This repo ships no `.mcp.json`, `.claude-plugin/` manifest, or plugin hooks, so there is
    nothing for the validator to check. Likewise the `--plugin-dir`, `--channels`, and
    `claude plugin uninstall/update` fixes.
  - **MCP resource lists now skip MCP Apps UI resources.** This server registers no MCP
    resources (only `investigation.*` tools), so there is nothing to skip.
  - **`mcp_tool` hooks waiting for their server to connect.** No hooks are configured in
    `.claude/settings.json`.
  - **`"attribution": false` in `settings.json`.** Not adopted: AGENTS.md requires the
    `Co-Authored-By` trailer on every commit, and `.claude/settings.json` deliberately keeps
    the object form (which older CLI versions also accept; they skip a file containing the
    boolean).
  - **Self-hosted runner system prompt files (`--system-prompt-file`), Claude apps gateway
    changes (`assume_role`, `guardrail`, `telemetry.resource_attributes`, desktop policy
    keys, `envHelper` path refusal), and the server-side auto-mode classifier changes /
    `CLAUDE_CODE_AUTO_MODE_SERVER`.** No self-hosted runners (hard constraint 4), no gateway
    config, and no model-provider SDK (hard constraint 1).
  - The remaining 2.1.281 items (session resume/prompt-cache fixes, stream/proxy handling,
    dangerous-`rm` and permission-rule hardening, sandbox fixes, `--agents` file path,
    `/insights` auto mode recommendation, vim mode and other TUI/dialog/list fixes, Windows
    fixes, VS Code, Claude Code on the web, Claude Tag, and Code Review items) are host-side
    session, UI, or cloud internals with no MCP transport, registration, tool-description,
    or auth surface here.

  **Reviewed and not applicable (2.1.280), grouped by why:**

  - **Added `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH`, raising the previously-fixed 2,048-char
    cap on MCP tool descriptions and server instructions.** This server's own tool
    descriptions (`registerInvestigationTools` in `register-tools.ts`, currently the generic
    `Production Master investigation tool: <name>`, well under 100 characters each) and its
    `McpServer` construction (`http.ts` / `stdio.ts`, no `instructions` field set at all) sit
    nowhere near the *old* 2,048-char cap, so nothing here was ever truncated and nothing
    needs the new higher one. Recorded as a future opportunity below rather than acted on now
    — richer per-tool descriptions were already possible under the old cap, so this variable
    doesn't newly unlock anything for this repo today, and writing them is a documentation
    judgment call, not a compatibility fix.
  - **Claude Opus 5.5 (`claude-opus-5-5`) as the new default Opus model** is model-routing
    behavior. AGENTS.md hard constraint 1 (ip-guard-enforced) means this server never imports
    a model-provider SDK or selects a model of any kind, the same reasoning that already
    excluded the 2.1.278 auto-mode-classifier default.
  - **Fixed several crash/hang bugs in resume, background agents, and MCP tool messaging
    (including background subagent messages silently lost in headless/SDK sessions).** This
    is Claude Code's own subagent-to-parent messaging inside a single client session — a
    different mechanism from an MCP tool call's request/response cycle, which is what this
    server's transports (`http.ts` / `stdio.ts`) actually implement. It doesn't touch how a
    `production-master` tool call is sent, relayed, or answered; the same distinction that
    already separated the 2.1.243/2.1.246 MCP-reconnect fixes (which *do* apply here) from
    other host-side session-reliability fixes (which don't).
  - **`hook_execution_complete` OTel event gaining hook output size stats** presupposes
    configured hooks. This repo's `.claude/settings.json` defines none.
  - The symlink-write permission-rule fix, the auto-mode safety-check retry backoff, the
    Write-tool alt-param-name validation fix, mouse support in more fullscreen lists, the TUI
    /keyboard/dialog fixes, the model-switch prompt-cache-miss fix, resumed-fork-subagent tool
    list handling, `installed_plugins.json` losing commit info, the manifest.json skill
    name-collision fix (no `.claude-plugin/` manifest in this repo, the same reasoning already
    recorded for 2.1.269/2.1.273/2.1.275), background-shell-task exit-code misreporting, and
    the Artifact-tool fixes are all host-side coding-tool/UI internals with no MCP transport,
    registration, tool-description, or auth surface this server or its docs touch.
  - **Cloud/self-hosted runner reliability fixes** don't apply either way: AGENTS.md hard
    constraint 4 already restricts this repo's CI to GitHub-hosted `ubuntu-latest` runners
    only, so there is no self-hosted runner fleet here for a self-hosted-runner fix to reach.

- **Claude Code target bumped to 2.1.278** (from 2.1.274) in `.claude-code-version`. Covers
  the 2.1.275–2.1.278 delta; nothing in it is a compatibility break for this repo (confirmed
  below), so this is a documentation-only advancement pass.

  **Adopted, both low-risk and directly traceable to a changelog entry:**

  - [Quick Start → stdio](docs/user/quick-start.md#option-b--run-over-stdio-local) now
    proactively covers headless/CI consumers of this server. A CI pipeline that runs a cold
    `npx -y @production-master/mcp` install on every job should **preinstall or cache** the
    package, leave (or raise) `CLAUDE_CODE_MCP_STARTUP_WAIT_MS` rather than capping it at
    15s/`0`, and **retry or assert MCP registration** before a one-shot prompt that needs
    these tools. The variable itself shipped in 2.1.274 and remains documented in
    Troubleshooting, whose 2.1.274 note now points at that Quick Start guidance instead of
    recommending a short or zero wait for tool-dependent CI. Quick Start treats a short or
    zero wait as the wrong default for tool-dependent CI, because a one-shot `claude -p`
    has no later turn once the wait expires.

  **Reviewed and not applicable:**

  - **Removed the deprecated TaskOutput tool (2.1.277).** Grepped the whole repo (source,
    docs, workflows, skills) for any reference — there is none. This server is the MCP
    *server*, not a Claude Code client or agent script, so it never itself calls Claude Code's
    own tools; the removal has no surface here.
  - **AGENTS.md support (2.1.277)** — Claude Code now reads `AGENTS.md` natively when a
    project has no `CLAUDE.md`. This repo has both, and `CLAUDE.md` already starts with
    `@AGENTS.md` by design (see AGENTS.md's own header), so Claude Code keeps reading
    `CLAUDE.md` exactly as before; nothing changes. Recorded as a future opportunity below
    since the manual `@AGENTS.md` pointer becomes redundant *for Claude Code specifically*
    once native discovery lands, but Cursor and Codex still need their own adapter files, so
    nothing to remove yet without a multi-client decision.
  - **Syncing claude.ai-enabled skills/plugins into terminal sessions, opt-out via
    `syncClaudeAiSkills`/`syncClaudeAiPlugins` (2.1.275)** — this is a personal-account
    convenience for a contributor's own terminal session, not a project-level toggle this
    repo's tracked `.claude/settings.json` should force either way; AGENTS.md's "Skills
    bridge" section already keeps `.claude/skills/` as the single canonical location
    regardless of what syncs into any one contributor's session. Recorded as a future
    opportunity below in case it's ever observed to cause inconsistent behavior across
    contributors.
  - `/plugin install <plugin> --marketplace <source>` (2.1.275) and `--accept-command
    <sha256>`-style plugin flags again presuppose a bundled plugin, which this repo has
    never had (no `.claude-plugin/` manifest, the same reasoning already recorded for
    2.1.269/2.1.273 above). The plugin/marketplace secret-leak fix and the
    marketplace-update deletion-on-fetch-failure fix are host-side plugin CLI bugs with the
    same non-applicability. The send-now key binding is interactive-terminal UX, irrelevant
    to a non-interactive MCP server.
  - `CLAUDE_GATEWAY_PROXY_IS_EGRESS_BOUNDARY` and the gateway `headers:` map (2.1.277) are
    Claude apps gateway configuration — the same gateway-config bucket already excluded for
    prior releases; this repo has no gateway config of its own.
  - **Auto mode's server-side classifier default and the `/status` "Auto mode server" row
    (2.1.278)**, opt-out via `CLAUDE_CODE_AUTO_MODE_SERVER`, are model-routing/billing
    behavior. This server has no LLM/model-provider SDK of any kind (AGENTS.md hard
    constraint 1, ip-guard-enforced) and no gateway config, so there is nothing for this
    change to touch.
  - The Grep/Glob/Write/Edit tool reliability fixes, plugin install/reload fixes, and
    sandboxed-Bash fixes (2.1.277) are host-side coding-tool internals with no dependency on
    this repo's own code or docs.

- **Cursor 3.11 (+2026-09-10 / desktop 3.21.13):** bump desktop CLI pin **3.20.17 → 3.21.13** (download line 2026-09-18; feature **3.11** / date **2026-09-10** unchanged). Advance `cli_changelog_date` **2026-08-11 → 2026-08-26** (document CLI persistent sessions for long local `agent` smoke of this MCP server). No server code or MCP schema change. Cursor-only; other platform nightlies untouched.

### Future opportunities

- **MCP progress notifications for long-running investigation calls (Claude Code 2.1.283
  fixed background continuity for them).** This server's tools currently return only a final
  `text` result; nothing is sent while a slow upstream call is still in flight. Now that a
  long call moved to the background no longer discards progress updates, emitting MCP
  progress notifications from the relay (`tool-router/index.ts`) could give a caller visible
  feedback during a slow investigation instead of silence until the final result. Not adopted
  now: it depends on whether the hosted service exposes any intermediate signal at all for
  `requestUpstream` to relay (checked, and it currently doesn't — `upstream.ts` awaits one
  response), so this is a hosted-service question before it's a client one.
- **Per-tool `_meta['anthropic/alwaysLoad']` (Claude Code 2.1.285).** A tool can now opt
  itself out of a server-level `alwaysLoad` and stay deferred to tool search even when the
  client config marks the whole server `alwaysLoad: true`. All 20 `investigation.*` tools
  are registered identically in `register-tools.ts` with no way today to tell a
  frequently-used tool (e.g. starting or listing an investigation) from a rarely-used one
  that would be fine staying deferred. Using this would first need someone to decide which
  of the 20 tools are "core" — a usage-pattern judgment call, not a nightly maintenance
  decision — so it's recorded here rather than guessed at. **Sharper since Claude Code
  2.1.287:** a server-level `alwaysLoad: false` now defers *every* tool behind tool search
  regardless of this per-tool meta flag — the per-tool opt-out only ever mattered against a
  server-level `alwaysLoad: true`. This repo's own Quick Start examples set `alwaysLoad`
  neither way, so the clarification changes nothing here today, but it narrows what adopting
  this would actually buy a deployment that does set `alwaysLoad: false`.
- **Rename the `run-production-master-mcp` skill to `verify` (Claude Code 2.1.286 commit
  guidance).** Claude Code now runs a project or user skill literally named `verify` right
  before committing (skipped for docs-only and tests-only commits), which would make
  CLAUDE.md's "run the validation skill... before declaring any task done" reminder mostly
  automatic instead of relying on every session remembering to do it by hand. Not adopted
  now: `run-production-master-mcp` is referenced by name as *the* canonical skill in
  multiple places (`CLAUDE.md`, this file's own history, and the skill's own
  self-description), a rename is a repo-wide naming decision, and the auto-run trigger
  ("right before committing") is a narrower moment than "before declaring any task done" —
  worth doing deliberately, not as a drive-by edit.
- **MCP URL-mode elicitation for login (Claude Code 2.1.281, 2026-07-28 protocol).** A server
  can ask the client to open a browser-based flow, which could one day replace hand-managed
  bearer tokens with a sign-in link. That is an auth-model change for the hosted service (a
  browser flow, token issuance, and storage), not something to build in this pass-through
  relay, and it only works on 2026-07-28 protocol connections. Revisit if the hosted service
  adds a browser sign-in and wants this server to surface it, keeping hard constraints 3 and 5
  (no stored or logged tokens) intact. **Claude Code 2.1.287** added a
  `"bareElicitationCapability": true` client config knob and made MCP URL prompts wait for
  "I'm done, continue" — both client-side refinements to the same elicitation path this
  opportunity already tracks; neither changes the assessment above on its own.
- **Consider richer per-tool descriptions in `registerInvestigationTools` (`register-tools.ts`)
  now that Claude Code has repeatedly raised the ceiling on MCP tool-description length.**
  Today every `investigation.*` tool gets the same generic `Production Master investigation
  tool: <name>` string, which was already free to be longer and more specific under the
  *original* 2,048-char cap — none of the later increases unlock this, they just raise the
  ceiling further: `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH` (2.1.280, opt-in override), the
  default sent-up-front cap 2,048 → 4,096 (2.1.296), and the cap on a description loaded
  through tool search 2,048 → 16,384 (2.1.295). `@production-master/mcp-tool-contract`
  attaches no `.describe()` metadata to its zod schemas (checked directly against the
  published package), so there is no contract-sourced text to surface without hand-writing it
  here, and picking the right level of protocol detail to expose per tool (without drifting
  into describing investigation *behavior*, which belongs upstream) is a documentation
  judgment call best made deliberately rather than as a nightly maintenance pass.
- **Drop the manual `@AGENTS.md` pointer in `CLAUDE.md` once every agent this repo targets
  supports native `AGENTS.md` discovery.** Claude Code does as of 2.1.277; Cursor and Codex
  don't yet, and `.cursor/rules/000-project.mdc` still exists as a thin pointer for Cursor.
  Revisit once (or if) the other targets converge, rather than diverging Claude Code's setup
  from theirs now.
- **Consider `syncClaudeAiSkills: false` / `syncClaudeAiPlugins: false` in
  `.claude/settings.json`** if a contributor's personal claude.ai-synced skills or plugins
  are ever observed to produce session behavior that diverges from what `.claude/skills/`
  alone would produce. Not adopted now — this task found no evidence of the problem, and a
  settings change without one would be speculative.

- **Claude Code target bumped to 2.1.274** (from 2.1.273) in `.claude-code-version`.

  **Adopted, both low-risk and directly traceable to a changelog entry (2.1.274):**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity) gained
    four notes for the 2.1.274 delta, each tied to this server's actual transport
    surface rather than added speculatively:
    - Streamable HTTP MCP tool calls no longer hit a hard ~5 minute client-side
      timeout — directly relevant since `http.ts` implements exactly that transport,
      and some investigation tool calls legitimately run longer than a few seconds.
    - A `type: "http"` entry whose negotiation fell back to legacy HTTP+SSE no longer
      mishandles a 4xx/422 from the server it reaches — relevant because this
      server's `POST /mcp` can itself answer with an ordinary 401 (missing/invalid
      bearer) before MCP negotiation even starts.
    - Bedrock/Vertex/Foundry/telemetry-disabled sessions now default to MCP client v2
      (opt out via `MCP_SDK_GENERATION=v1` or `MCP_PROTOCOL_NEGOTIATION=legacy`),
      documented alongside the existing 2.1.233/2.1.247/2.1.271 notes for the same
      gateway-backed client population in the same section.
    - `CLAUDE_CODE_MCP_STARTUP_WAIT_MS` bounds how long a non-interactive
      (`claude -p`/CI) first turn waits on this server's stdio startup, or skips the
      wait entirely with `0` — a direct answer for a CI pipeline spawning
      `production-master-mcp` over stdio, extending the existing 2.1.221 headless
      note in the same section.

  **Reviewed and not applicable (2.1.274):** "fixed MCP tool calls refused with 403
  `insufficient_scope` being misreported as expired sign-in" presupposes an MCP
  server with its own OAuth sign-in/scope model — this server's auth is opaque
  pass-through bearer with no sign-in state and no OAuth scopes of its own, the same
  reasoning that already ruled out the 2.1.271 MCP OAuth client-registration fixes
  and the 2.1.273 sign-in-expiry wording change. "Fixed MCP prompts/resources not
  refreshing without a `listChanged` capability declaration" doesn't apply either:
  this server's `McpServer` is constructed with `capabilities: { tools: {} }` only
  (`http.ts` / `stdio.ts` — no `prompts`/`resources`), so there is nothing here for a
  client to refresh via `listChanged`. "Fixed sessions stuck endlessly retrying
  'unexpected tool_use_id' 400 errors" is a model-API tool-use-block reliability fix
  with no dependency on which MCP server supplied the tool, the same bucket as other
  host-side model-protocol fixes excluded from prior reviews. The visible low-memory
  warning, the `effort` attribute on the `claude_code.llm_request` OTel span, the new
  `claude_code.managed_settings_resolved` OTel event, and the leaner `/code-review`
  inline prompts are all host UI/telemetry/workflow behavior with no MCP transport,
  registration, or auth surface this server or its docs touch — the same bucket as
  the OTEL/gateway-header exclusions already recorded for 2.1.273.

## [0.1.1] - 2026-09-17

### Fixed

- **The server reports its real version.** Both transports hardcoded `0.1.0` in the MCP
  `initialize` handshake; they now read `version` from the package's own `package.json`,
  and the stdio seam test asserts the spawned build reports that version.
- **`bin` path normalised** to `dist/bin.js`. npm rewrote `./dist/bin.js` at publish
  time and warned; the published entry point was unaffected.

### Release process

- First release published by GitHub Actions through npm trusted publishing (OIDC) —
  no npm token exists for this package, and publishing with one is disabled.

## [0.1.0] - 2026-09-17

First npm publish of `@production-master/mcp`, done by hand from `main` at `a1ee120`
so a trusted publisher could be attached (npm requires the package to exist first).
It contains every entry below, down to the initial scaffold.

- **Container image for the HTTP transport.** New `Dockerfile` and
  `.github/workflows/publish-image.yml`: every pull request builds the image and
  smoke-tests the built container; every push to `main` publishes
  `ghcr.io/productionmasterai/production-master-mcp:sha-<short>` (and `:<version>` on a
  `v*` tag) with a build-provenance attestation. There is no `latest` tag — pin an
  immutable one. No hosted endpoint is live yet; the client badges and the host-test
  caveat below are unchanged.
- **`GET /health`** on the HTTP transport — a liveness answer that never calls the
  upstream, so a hosted-service blip cannot mark every replica unhealthy at once.
- **`--http` now refuses to start without `PM_API_URL`**, instead of listening, passing
  health checks, and failing only on the first tool call.

- **Red `main` now escalates to a tracked issue.** New
  `.github/workflows/main-red-escalation.yml`: when `CI` fails on a push to `main`, it opens
  (or comments on) one reused issue titled `main is red: CI`, and closes it on the next green
  run. It acts only on the newest push run on `main`, so overlapping runs finishing out of
  order cannot close a newer failure's issue or open a stale one.

- **Cursor 3.11 (+2026-09-10 / desktop 3.20.17):** advance Cursor coverage through **Projects** (coordinator agent, shared context, subscriptions) and desktop CLI **3.18.9 → 3.20.17**. Feature pin remains **3.11**. Cursor-only; other platform nightlies untouched.
### Changed

- **Claude Code target bumped to 2.1.273** (from 2.1.272) in `.claude-code-version`.
  2.1.272 itself shipped no published entries ("bug fixes and reliability
  improvements"), so the real review is the 2.1.273 delta.

  **Adopted, both low-risk and directly traceable to a changelog entry (2.1.273):**

  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity)
    gained a note for 2.1.273's new disconnect notification: when Claude Code's
    automatic reconnection to an MCP server gives up, it now shows an explicit
    notice naming the server and pointing at `/mcp`, instead of a genuine outage
    only surfacing as a failed `production-master` tool call or an emptied tool
    list. This extends the existing 2.1.243/2.1.246 reconnect-reliability notes in
    the same section — nothing to change in the server itself, since it owns no
    part of the client's reconnect loop, but it's worth documenting as the
    clearest signal yet that a connection is genuinely down rather than merely
    slow.

  **Reviewed and not applicable (2.1.273):** "Improved the error shown when an
  MCP server's sign-in expires mid-session to say how to re-authenticate (`/mcp`)"
  presupposes an MCP server with its own sign-in/OAuth flow — this server's auth
  is opaque pass-through bearer with no sign-in state of its own to expire, the
  same reasoning that ruled out the 2.1.271 MCP OAuth client-registration fixes
  above. The `x-claude-code-request-class`/`-agent-type`/`-prev-tool-durations`/
  `-compaction`/`-context-compacted` gateway hint headers and the
  `OTEL_LOG_TOOL_DETAILS` real-server-name change are both about an LLM gateway or
  OTEL collector sitting in front of the *model* API — this repo has no LLM/
  model-provider SDK anywhere (AGENTS.md hard constraint 1, ip-guard-enforced) and
  no telemetry docs of its own to update. `--accept-command <sha256>` for
  `claude plugin install`/`update` and the `modelPricing` multiplier again
  presuppose a bundled plugin or a chargeback billing setup, neither of which
  this repo has (no `.claude-plugin/` manifest, consistent with the 2.1.269 note
  below). Per-command `allowed_domains` for Bash/PowerShell/Monitor sandboxing
  and `omitClaudeMd` agent frontmatter are the same non-applicable cases already
  recorded for 2.1.271 (no sandbox network policy surface in
  `.claude/settings.json`, no `.claude/agents/` here). The rest of the 2.1.273
  delta (Remote Control session forking and fast mode, `/config` mouse support,
  `--drain-marker-file`, spinner tips, the Bash-permission-checker and
  `blockReadsOutsideWorkingDirectories` fixes, prompt-cache/thinking-retention
  fixes, `.git/info/exclude` and stale-symlink-permission fixes, the
  context-meter/auto-compact accounting fix, `/tui`/scheduled-task/SDK-subagent-
  background fixes, `/install-github-app` SAML wording, the doubled-ellipsis
  spinner glitch, the frontend-design-plugin false-positive tip, the 2.1.268
  Read/Edit-deny-rule revert, and every VSCode/Windows/Claude-Code-on-the-web/
  Claude-Tag/Code-Review platform-specific item) is host-side UI, terminal,
  workflow, or platform behavior with no MCP transport, registration, or auth
  surface this server or its docs touch.

- **Claude Code target bumped to 2.1.272** (from 2.1.270) in `.claude-code-version`.
  2.1.272 itself is "bug fixes and reliability improvements" with no published
  entries, so the real review is the 2.1.271 delta.

  **Adopted, both low-risk and directly traceable to a changelog entry (2.1.271):**

  - [Troubleshooting → Transport mismatch](docs/user/troubleshooting.md#transport-mismatch)
    gained a fourth "connected but no tools" case for the tool-search fix: before
    2.1.271, Claude Code's tool search could fail to resolve one of this server's
    `investigation.*` tools when Claude called it by its short contract name instead
    of the full `mcp__production-master__investigation.*` wire name that
    `wireToolName` (`register-tools.ts`) registers. With 20 tools on this server,
    that shape is exactly what deferred tool-loading exercises, so this is a real
    symptom users of this server could hit, not a hypothetical — worth documenting
    even though there is nothing to change in the server itself (the wire names and
    resolution were always correct; only the client's search-time lookup was wrong).
  - [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity)'s
    existing Bedrock/Vertex/Foundry paragraph (2.1.247) got a one-sentence addendum
    for 2.1.271's `alwaysLoad` improvement on Foundry / Claude Platform on AWS
    sessions: a server marked `alwaysLoad` that finishes connecting mid-conversation
    is now usable the very next turn instead of needing an extra tool-search round
    trip. Documented as information for anyone who already sets `alwaysLoad` on
    those gateways — this repo's own Quick Start examples don't set it, so no
    config example changed.

  **Reviewed and not applicable (2.1.271), grouped by why:** the three MCP OAuth
  client-registration fixes (consent-denial re-registration, redirect-URI reuse,
  concurrent-write races) all presuppose an OAuth-based MCP server; this server's
  auth is opaque pass-through bearer, the same reason the 2.1.229/2.1.231 OAuth
  fixes didn't apply, and it has no client registration of its own to race or
  reuse. The enterprise `managed-mcp.json` parse-failure fix (an unparseable file
  now keeps exclusive MCP control and warns instead of being silently ignored) is
  self-hosted-runner behavior — this repo's CI is GitHub-hosted `ubuntu-latest`
  only (AGENTS.md hard constraint 4, `.claude/rules/constraints.md` §6); no
  self-hosted runner label appears anywhere in `.github/workflows/`, so there is no
  `managed-mcp.json` here to be malformed either way. `claude mcp serve`'s new
  30-second progress heartbeat for long-running tool calls is unrelated to this
  repo despite the name overlap: `claude mcp serve` turns Claude Code *itself*
  into an MCP server, whereas this repo ships its own standalone MCP server
  (`packages/mcp-server`, via `@modelcontextprotocol/sdk` directly, launched from
  `bin.ts`) that Claude Code connects *to* as a client — the fix doesn't touch the
  client-side long-poll behavior this server's own HTTP/stdio transports rely on.
  `omitClaudeMd` agent frontmatter presupposes custom/plugin subagents, which this
  repo doesn't define (no `.claude/agents/`, consistent with the existing
  Workflow-tool note below). Per-command `allowed_domains` for Bash/PowerShell/
  Monitor in auto mode with sandboxing has no config surface here — `.claude/
  settings.json` sets a plain `permissions.allow` list, not a sandbox network
  policy, and this server's own network egress (`PM_API_URL`) is unrelated to the
  contributor's local Bash sandbox. The rest of the 2.1.271 delta (fast mode,
  `/config` mouse support, `--drain-marker-file`, `modelPricing` multiplier,
  desktop-app spinner tips, org-policy caching/refresh fixes, Bash permission-check
  fixes for `fmt`/`column`/wildcards/variable-declaration flags,
  `blockReadsOutsideWorkingDirectories` prompt-skipping fixes, the `.git/config
  .lock` fix, macOS settings-watcher polling fallback, resumed-`-p`-session and
  LLM-gateway-`text/plain` fixes, MCP `list_changed`-loop CPU fix, Ctrl+O/`/mcp`
  Remote Control input fixes, cross-session-message delivery notices, background-
  command double-start fix, `/model`/`/reload-skills`/`/resume`/`/teleport`/
  `--resume`/`/artifacts`/background-session-watch fixes, custom-agent loading
  from a zero-inode drive, host-config-snapshot/64 MiB fix, skill-trash cleanup,
  terminal rendering/input/exit fixes, and the dynamic-workflow/Markdown-artifact/
  Artifact-tool/`/mobile` improvements) is host-side UI, terminal, workflow, or
  gateway-credential behavior with no MCP transport, registration, or auth surface
  this server or its docs touch.

- **Claude Code target bumped to 2.1.270** (from 2.1.268) in `.claude-code-version`.
  2.1.270 ships only a fix for a 2.1.269 regression, so the real review is the
  2.1.269 delta; 2.1.270 itself is covered by the compatibility note below.

  **Compatibility (2.1.270):** before this release, read-only git commands in Bash
  could unexpectedly ask for permission after a session had been running for a
  while — a regression introduced in 2.1.269. `.claude/settings.json` explicitly
  allow-lists `Bash(git status)`, `Bash(git diff *)`, and `Bash(git log *)` on the
  premise that they never prompt; a contributor who hit the regression on 2.1.269
  would have seen exactly those allow-listed commands stop and ask anyway, for no
  change on this repo's side. 2.1.270 restores the documented behavior — nothing to
  change here beyond the version pin, but worth citing since this repo's own
  settings depend on the behavior that regressed.

  **Adopted, both low-risk and directly traceable to a changelog entry (2.1.269):**

  - `bashEditDiffEnabled: true` added to `.claude/settings.json`. When the Bash
    tool itself edits a file (e.g. `sed -i`, sending output through `tee`, or an
    in-place patch), the tool result now includes a diff of what changed. This
    repo's own skill (`.claude/skills/run-production-master-mcp/SKILL.md`) and
    `AGENTS.md` both expect an agent to cite real command output as proof of a
    change, and a shell-driven edit previously left that diff for the agent to
    reconstruct by hand (or skip). Costs nothing at this repo's size.

  **Checked against something this repo already relies on and found already
  correct, not merely inapplicable (2.1.269):** the fix for the built-in
  attribution reminder overriding a CLAUDE.md/memory rule against commit/PR
  attribution. This repo doesn't ask for *no* attribution — `.claude/settings.json`
  sets `attribution.commit` (a managed-settings-style field, not CLAUDE.md prose),
  and the fix note itself says managed-settings lines apply either way. So this
  repo's attribution line was never at risk from the pre-2.1.269 bug in the first
  place, for the same reason a prose-only CLAUDE.md rule now is on 2.1.269+: it
  uses the setting the reminder is built to defer to. No change made; confirmed
  correct.

  **Reviewed and not applicable**, grouped by why: `claude plugin eval`,
  organization-plugin-loading-headless, plugin-archive extraction permissions/
  world-writable-bits/stale-file security fixes, and the plugin `headersHelper`
  consent-prompt host-misread fix all presuppose a bundled Claude Code plugin —
  this repo ships no `.claude-plugin/` manifest (see the existing note in
  [Troubleshooting → Connectivity](docs/user/troubleshooting.md#connectivity));
  the synced-plugin-MCP-servers-on-remote-resume fix is the same case from the
  other direction. `OTEL_METRICS_INCLUDE_REPOSITORY` and the managed-settings
  approval dialog's gRPC-collector-naming fix presuppose OpenTelemetry
  configuration, which this repo has none of. `CLAUDE_CODE_GATEWAY_MODEL_DISCOVERY_TIMEOUT_MS`
  presupposes an LLM gateway, which is out of scope under the no-provider-SDK
  constraint (AGENTS.md §1). `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS`
  presupposes the Workflow tool, which this repo doesn't use (no `.claude/agents/`,
  no workflow scripts). `/output-style` and the `/focus` spinner tip are
  interactive-session polish with no repository-level surface. The `Edit()`/Bash
  `tee` deny-rule-bypass and bare-`!`-permission-rule-leak security fixes have
  nothing to bite on here: `.claude/settings.json` is a plain allow-list with no
  path-scoped deny rules and no `!`-prefixed entries. The MCP-reconnect-on-
  query-param-reorder fix has no surface either — every documented client entry
  in [Quick Start](docs/user/quick-start.md) points at a bare `<server-url>/mcp`,
  never a URL carrying query parameters. Prompt-cache partial-invalidation
  reliability, `/ultrareview --post`, Artifact-database scratchpad-read approval,
  and the `anthropic-skills:<name>` sync-naming change are host-side behavior
  with no documented workaround or usage in this repo to update (no Artifact
  usage, no `/ultrareview`, and this repo's one skill lives in `.claude/skills/`,
  never synced from claude.ai).

  **Future opportunity, not adopted:** if this repo ever ships a bundled Claude
  Code plugin (e.g. a `.claude-plugin/` manifest that wraps `claude mcp add` for
  `production-master` into a one-command install), `claude plugin eval` would be
  worth wiring into `ci.yml` as an automated smoke test for it — noted for later,
  not built speculatively against a plugin that doesn't exist yet.

- **Claude Code target bumped to 2.1.268** (from 2.1.267) in `.claude-code-version`.
  Reviewed the single-release 2.1.268 delta for MCP-facing changes and anything this
  build+test+lint monorepo could put to use.

  **Adopted, both low-risk and directly traceable to a changelog entry:**

  - **[Quick Start](docs/user/quick-start.md): documented a `${VAR}` env-var
    placeholder as a lighter-weight alternative to `headersHelper` for a static
    token.** Claude Code has long expanded `${VAR}` from the environment in an
    MCP header value, but before 2.1.268 a secret resolved that way could still
    surface in plaintext in `/mcp` server details, `claude mcp list`/`get` output,
    and MCP login error text — the placeholder kept the token out of `.mcp.json`
    but not out of the client's own diagnostics. On 2.1.268+ those surfaces redact
    a `${VAR}`-resolved value exactly like a literal one, which makes it worth
    recommending for setups that don't need per-connection token minting. The
    callout also says what to do on an older client (stick with `headersHelper`,
    or avoid sharing `claude mcp list`/`/mcp` output).
  - **[Troubleshooting](docs/user/troubleshooting.md): documented "your message
    came through empty" right after an MCP tool call (fixed in 2.1.268).** This
    was a host-side rendering bug that could follow *any* MCP tool call,
    `production-master`'s included, with no relation to what the tool actually
    returned — exactly the kind of symptom this doc exists to tell apart from a
    real server failure, matching the pattern of the 2.1.246 "succeeded with
    nothing" entry already here.

  **Also checked and not applicable, each against something this repo actually
  has:** MCP server OAuth sign-in failing with "No available ports for OAuth
  redirect" (2.1.268) — this server is pass-through bearer only and explicitly
  never implements MCP OAuth (see the auth-failures section of
  [Troubleshooting](docs/user/troubleshooting.md)), so there is no OAuth redirect
  of this server's own for the port-binding fix to affect; the "N MCP servers need
  authentication" startup notice becoming once-per-server (2.1.268) — that notice
  is for servers using MCP OAuth sign-in, which again this server doesn't use;
  the workload-identity-federation-via-profile `401 … jti reused` fix (2.1.268) —
  `.github/workflows/claude.yml` authenticates `claude-code-action` with a plain
  `anthropic_api_key` secret, no WIF profile configured, so there is no shared
  profile for the race to hit; Bedrock/Vertex/Foundry sessions keeping the MCP
  tool list byte-stable across a conversation (2.1.268) — a host-side
  prompt-cache improvement for any MCP server's tools including this one's, with
  nothing for the server itself to change or a doc caveat to remove.

  **The rest of the delta has no surface here for the same hard constraints as
  prior reviews below:** the Claude apps gateway `pricing:`/`allow_cidrs`/
  `gatewayInternalNetworks` additions (this repo operates no gateway),
  `claude self-hosted-runner --remove-session-state` (GitHub-hosted `ubuntu-latest`
  CI only, and this flag is unrelated to that constraint's runner-label concern
  regardless), `--json` on `claude plugin install`/`uninstall`/`update`/`enable`/
  `disable` (no `.claude-plugin/` manifest), Artifact-tool fixes and browser-tab
  icons (no Artifact or Cowork usage), the task-tracking-tool model gating change
  (no TaskCreate/TodoWrite workflow documented here), and the CPU-busy-loop,
  WebFetch-deadline, Chrome, MEMORY.md-truncation, and terminal/UI polish fixes —
  no LLM/model-provider SDK, no hooks, no plugins or marketplace, no Workflow
  scripts or subagents.

  **Nothing else adopted this round.** `.claude-code-version` plus the two
  documentation additions above are the only changes.
- **Claude Code target bumped to 2.1.267** (from 2.1.263) in `.claude-code-version`.
  Reviewed the full 2.1.263 → 2.1.267 delta (2.1.264 does not exist as a public
  release; 2.1.266 is a pure regression fix for `CLAUDE_CODE_USE_GATEWAY`, which
  this repo doesn't set — no action) for MCP-facing changes and anything this
  build+test+lint monorepo could put to use.

  **Two items got close scrutiny because they land squarely on this repo's own
  topic — MCP connectivity — and both turned out not to apply:**

  - **"MCP servers declared `http` with only legacy HTTP+SSE support never
    connecting — now falls back automatically" (2.1.265).** Checked this against
    `packages/mcp-server/src/http.ts`: `production-master-mcp` serves `POST /mcp`
    with `StreamableHTTPServerTransport` only — stateless, JSON-response,
    POST-only, no legacy SSE stream endpoint alongside it. It was never one of
    the legacy-only servers this bug affected, and no doc here ever carried a
    workaround for it to remove.
  - **Improved handling of remote MCP servers needing sign-in — no OAuth client
    registered until authentication (2.1.265).** This server is pass-through
    bearer only and explicitly never implements MCP OAuth (see the `headersHelper`
    callout in [Quick Start](docs/user/quick-start.md) and the auth-failures
    section of [Troubleshooting](docs/user/troubleshooting.md)), so there is no
    sign-in flow of this server's own for the fix to change, and no existing
    doc caveat about it to update.

  **Also checked and not applicable, each against something this repo actually
  has:** `--plugin-dir` folder-of-plugins (2.1.265) — no `.claude-plugin/`
  manifest and exactly one skill, so there's no multi-plugin local-dev setup to
  simplify; the advisor-tool re-decision fix (2.1.265) — no advisor-tool
  workflow documented here; `maxEffortLevel` (2.1.267) — this repo gives no
  `/effort` cost-control guidance to revise; the `effort:` frontmatter fix
  (2.1.267) — `.claude/skills/run-production-master-mcp/SKILL.md` carries no
  `effort:` frontmatter.

  **The rest of the delta has no surface here for the same hard constraints as
  prior reviews below:** telemetry fields, the 1 GB tool-result disk cap,
  foreground-subagent/`SubagentStart`-hook resume fixes, the plugin-path
  symlink/backslash security fixes and the marketplace-path security fix
  (2.1.267), Artifact tool fixes, Cowork scheduled-task sandboxing (2.1.267),
  Workflow `agent()` schema validation, expired AWS/GCP credential retry
  behavior, managed `allowedHttpHookUrls`/`httpHookAllowedEnvVars`/
  `allowedChannelPlugins` fixes, and the `/diff`/Bash-description/`--resume`/
  artifact-publish polish — no LLM/model-provider SDK, no hooks, no
  `.claude-plugin/` manifest or marketplace, no Workflow scripts or subagents,
  no Cowork or Artifact usage, GitHub-hosted `ubuntu-latest` CI only.

  **Nothing adopted this round.** The delta touches no documented behavior or
  workaround in this repo; `.claude-code-version` is the only change.
- **Cursor 3.11 (+2026-09-02):** advance `changelog_date` **2026-08-27 → 2026-09-02** (feature **3.11** / desktop **3.18.9** unchanged). Document Cursor **Self-Hosted Machines** / Team Pools / partner sandboxes / computer use, and clarify they are not GitHub Actions self-hosted runners (public repo stays on `ubuntu-latest`). No server-side change. Cursor-only.
- **Claude Code target bumped to 2.1.263** (from 2.1.259) in `.claude-code-version`.
  2.1.262 does not exist as a public release, so the delta is 2.1.260 → 2.1.261 →
  2.1.263 (2.1.263 itself ships only "bug fixes and reliability improvements" with no
  published detail). Reviewed the full three-version delta for MCP-facing changes and
  for anything this build+test+lint monorepo could put to use.

  **Adopted, both low-risk and directly traceable to a changelog entry:**

  - `bashOutputMaxChars` and `taskOutputMaxChars` (2.1.261) raised to `128000` — the
    documented maximum — in `.claude/settings.json`. This skill's own contract
    (`.claude/skills/run-production-master-mcp/SKILL.md`) is to run `npm run build`,
    `npm test`, `npm run lint`, `npm run typecheck` and cite the output; `vitest`,
    `tsc`, and `eslint` output on a growing workspace set can exceed the previous
    30,000-character inline default, which would have made "cite the output" produce
    a silently truncated citation instead of a complete one. Raising both settings
    costs nothing at this repo's current size and removes that failure mode as the
    test/lint surface grows.
  - Noted `/skill-doctor` (2.1.261) in `CLAUDE.md`'s Claude-only addenda: this repo
    ships exactly one skill today, so there is nothing to prune yet, but a contributor
    running Claude Code here alongside other loaded skills can now check what each one
    costs before it accumulates.

  **Docs updated for two changes that bear on content this repo already documents:**

  - **A `managedMcpServers` (or `orgPluginSettings`) entry with a misspelled nested
    field used to deploy without complaint — fixed in 2.1.260.** [Quick Start](docs/user/quick-start.md)'s
    2.1.259 callout documents `managedMcpServers` as an org-wide rollout path for
    `production-master`. Before 2.1.260, a Claude apps gateway `desktop` policy
    typo inside that entry's nested object was not caught, so a rollout meant to
    reach every user could go out silently misconfigured. On 2.1.260+ the gateway
    refuses to start and names the field. Quick Start's `managedMcpServers` callout
    now says so, next to the existing 2.1.259 semantics note.
  - **VS Code's MCP servers dialog (2.1.261) gained an Add server form and a Remove
    action.** Quick Start already documents Cursor's Customize-page UI path (3.9+)
    for this same HTTP entry as an alternative to hand-editing config; the VS Code
    extension now has an equivalent, so Quick Start's Claude Code section notes it.

  **Reviewed and not applicable**, grouped by why: the great majority of this delta
  (VS Code UI/session-list fixes, Remote Control, agent teams, background/subagent
  session lifecycle, `/rewind`, terminal rendering, Bedrock/Vertex/Fable model paths,
  the diff panel, `/advisor`, `/reload-plugins`, plugin marketplaces, OAuth/gcp/OTel
  gateway plumbing, and the Workflow `agent({schema})` up-front validation) has no
  surface in this repo: no LLM/model-provider SDK (hard constraint, AGENTS.md §1), no
  `.claude/agents/` sub-agents or Workflow scripts (so `--append-subagent-system-prompt-file`
  doesn't apply either — no subagent prompt is ever passed as a CLI arg here), no
  `.claude-plugin/` manifest, no hooks, and no self-hosted runner (GitHub-hosted
  `ubuntu-latest` only, per constraint §6). Two items got closer scrutiny before being
  set aside as not applicable: the Bash `Read()`-deny-rule-on-arguments change from
  2.1.259 was reverted in 2.1.260 after it broke `npm run build` under a
  `Read(./**/build/**)` deny rule in every mode — moot here either way, since
  `.claude/settings.json` is an allow-list with no such deny rule (as already noted for
  the original 2.1.259 change below); and the managed `skillOverrides`
  alias/nested-name fix (2.1.260) has nothing to apply to, since this repo's one skill
  is referenced under its own unaliased, unnested name.
- **Claude Code target bumped to 2.1.259** (from 2.1.258) in `.claude-code-version`.
  Reviewed the single-version 2.1.259 delta for MCP-facing changes. Three items bear
  on this server's documented behavior and got docs updates; the rest were reviewed
  and found not applicable.

  **`managedMcpServers` is new: an org admin can now push an HTTP/SSE MCP server to
  every user centrally** (same entry shape as `.mcp.json`) instead of asking each
  engineer to run `claude mcp add`. `production-master` qualifies — it is a
  Streamable HTTP server, and a `managedMcpServers` entry that names a launch
  command is skipped, so this reaches the HTTP transport only, never stdio. Quick
  Start's Claude Code HTTP section now documents this as an alternative rollout
  path, with the sample entry shape, alongside the existing Cursor Team MCP callout.

  That addition changes what an existing enterprise allow/deny policy actually
  covers: **`allowedMcpServers` now governs only user-added entries (`claude mcp
  add`, project `.mcp.json`) — a `managedMcpServers` entry loads regardless of it,
  and keeping it out now requires `deniedMcpServers`.** `production-master`
  registered the documented way (`claude mcp add`, no plugin manifest here) is
  still governed by `allowedMcpServers` exactly as before. But an org that adopts
  the new `managedMcpServers` rollout path above and also wants it blockable must
  use `deniedMcpServers`, not `allowedMcpServers` — the new Quick Start callout and
  the existing allow/deny bullet in Troubleshooting → Connectivity both now say so,
  so a `managedMcpServers` deployment an org meant to keep optional doesn't
  silently become mandatory.

  **"Connected but no tools" gets one more version answer.** Before 2.1.259, an MCP
  server that disconnected while Claude Code was still listing its tools could be
  left showing as connected with an empty tool list instead of a failed/disconnected
  state — the same symptom class as the mid-turn-connection bug fixed in 2.1.224,
  now closed for the tool-listing window too. Troubleshooting → Transport mismatch
  now names it next to the 2.1.224 note: if `production-master` shows connected in
  `/mcp` with no tools listed, update Claude Code before re-registering or debugging
  the server.

  Reviewed and not applicable, in roughly the published entry's order:
  `--permission-prompts none` (unattended-headless-host ergonomics, not this
  server's registration flow), `glab` MR recognition (this repo is hosted on GitHub
  only), `--json` for `claude plugin validate` (no `.claude-plugin/` manifest here),
  concurrent-session `~/.claude.json` reversion and the rejected-thinking
  every-later-turn bug (client-side session state), the Bash `Read()` deny-rule
  gaps fix (`.claude/settings.json` here is an allow-list with no deny rule for the
  gaps to matter to), the prompt-cache/OAuth-refresh and fullscreen-blank-conversation
  fixes, auto-mode running an unsupported frontmatter model and
  `CLAUDE_CODE_MAX_CONTEXT_TOKENS` on Vertex-style IDs (no `.claude/agents/` or model
  config here), the background GitHub-connection check on claude.ai launches,
  `--resume` on an empty attachment, frontmatter `model:` ignored interactively (no
  agents defined), the Artifact-publishing fix, managed `forceRemoteSettingsRefresh`
  at startup, hook-created-worktree isolation (no hooks defined), OpenTelemetry
  metrics missing user/org fields (no telemetry config here), the file-edit
  permission-dialog truncation and repository-detection fixes, managed settings now
  refusing to start when unparseable (this repo ships no managed-settings file of
  its own to get that wrong), Stop not stopping background agents and duplicate
  agents on workflow resume (no background agents or workflows defined), the
  marketplace trailing-slash `.git` fix (no marketplace here), blocking-Stop-hook
  reasoning loss (no hooks), the 60-second remote-session stall after a
  browser-hosted MCP server's page closes (this server is never browser-hosted),
  worktree-isolated Bash-loop refusals, terminal resize/render performance,
  `/workflows` JSON rendering (no workflows), the `/install-github-app` GitLab
  messaging change, and nested background-subagent transcripts (no subagents
  defined). One more MCP item, reviewed and left undocumented as too minor to
  warrant a Troubleshooting entry: headless/SDK sessions now finish connecting
  configured MCP servers roughly 50ms sooner at startup — a host-side speed-up
  with no behavior for this server's docs to describe.
- **Claude Code target bumped to 2.1.258** (from 2.1.257) in `.claude-code-version`.
  Reviewed the single-version 2.1.258 delta for MCP-facing changes: none found. Both
  items in that release are host-side fixes with no MCP transport, registration, or
  pass-through-auth surface here — a macOS 12 (Monterey) launch regression introduced
  in 2.1.255, and remote/scheduled sessions failing with "user messages must have
  non-empty content" after a re-sent permission approval could not be applied. Neither
  touches this server's HTTP/stdio transports, the documented `claude mcp add`
  registration flows, or the pass-through-auth design — no docs or code changes follow
  from this bump.
- **Claude Code target bumped to 2.1.257** (from 2.1.252) in `.claude-code-version`.
  2.1.253–2.1.256 do not exist as public releases, so the whole delta is the single
  2.1.257 entry. Reviewed it end to end for MCP-facing changes. Two items bear on
  this server's own documented behavior and got docs-only updates:

  `/mcp reconnect` and `/mcp enable` could previously reconnect a settings-file MCP
  server that a managed MCP allow/deny list — or `strictPluginOnlyCustomization`
  loaded after startup — should have blocked, evading the enterprise policy that was
  supposed to keep it out. `production-master` is registered exactly that way: an
  ordinary settings-file entry from `claude mcp add`, never a plugin-bundled server
  (this repo ships no `.claude-plugin/` manifest). An org relying on
  `strictPluginOnlyCustomization` or an allow/deny list to keep `production-master`
  out (or in) was relying on that enforcement holding across a reconnect, which it
  didn't before this fix. Troubleshooting's Connectivity section now names it, so a
  `production-master` registration that used to survive a reconnect it shouldn't
  have reads as a host-version answer, not a policy hole in this server.

  Claude Code's own MCP connection and OAuth debug/error logs now redact
  credentials carried in a server's URL or request headers. This server never
  implements MCP OAuth — pass-through bearer only, see `upstream.ts`'s
  `scrubToken` — and never logs the forwarded token on its own side either way. But
  a verbose or `--mcp-debug` Claude Code session logs *its own* view of the
  handshake, headers included, and until now that log lived entirely client-side,
  outside anything this server controls. Troubleshooting's "Still stuck?" section
  — which already carries the 2.1.234 note about diagnostic output leaking secrets
  — now also names this one: a debug log captured on Claude Code 2.1.257+ redacts
  the bearer out of that client-side view too, in addition to (never instead of)
  this server's own never-log-the-token design.

  Reviewed and not applicable, in roughly the published entry's order: Fable 5.1
  and gateway model-discovery `description` support (model selection — this
  server holds no LLM/model-provider SDK of any kind, the hard constraint in
  `AGENTS.md` §1 and CI's `no-llm-sdk` job); `timeFormat`/`timeZone`, `/effort s`,
  and the `/doctor` stale-sandbox-mask warning (terminal/session ergonomics with
  no server surface); the auto-mode Containment Escape rule and
  `permissions.blockReadsOutsideWorkingDirectories` (this repo's own scripts and
  CI never fetch cloud metadata credentials or read outside the working
  directory — nothing here does the kind of thing that rule exists to catch);
  `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` (this repo defines no `.claude/agents/`
  sub-agents, only the one build/test/lint skill, which spawns nothing); the
  WebSocket MCP connection error-logging fix (this server exposes Streamable
  HTTP and stdio only, never a WebSocket transport); the `claude mcp add/remove`
  FIFO/device-file-symlink hang fix and the `strictPluginOnlyCustomization`
  leftover-OAuth-credential cleanup (this repo ships no `.mcp.json` and this
  server holds no OAuth credentials to leave behind); the Bash `Read()`/`Edit()`
  deny-rule redirect/`tac`/`egrep` fix and the compound-command/subshell
  `permissions.ask` fix (`.claude/settings.json` here is an allow-list of
  specific commands with no security-relevant deny rule for either fix to
  matter to); the plugin-component symlinked-path fix (no `.claude-plugin/`
  manifest — this repo is not a plugin); `defaultMode: "bypassPermissions"` in
  project settings now being ignored (neither `.claude/settings.json` here sets
  a `defaultMode` at all); the self-hosted-runner git-push-negotiation
  improvement (`.claude/rules/constraints.md` §6 and every workflow under
  `.github/workflows/` run GitHub-hosted `ubuntu-latest` only — there is no
  self-hosted runner here to improve); `/code-review --comment` posting to
  GitLab via `glab` (this repo is hosted on GitHub only); and the sandboxed
  trailing-dot denied-domain fix (no `sandbox.network` policy is configured
  anywhere in this repo). Everything else in 2.1.257 — the VS Code session-list,
  model-picker, and archive-session changes; rendering-performance and
  prompt-input-responsiveness improvements; policy-helper, telemetry, and
  managed-settings diagnostics; Remote Control, `/btw` history, and `/schedule`
  changes; background-session, subagent-transcript, and prompt-cache
  reliability fixes; and the rest of the CLI/session-management fixes — is
  host- or client-side with no MCP transport, registration, or
  pass-through-auth surface here.
- **Claude Code target bumped to 2.1.252** (from 2.1.251) in `.claude-code-version`.
  Reviewed the single-version 2.1.252 delta for MCP-facing changes: none found.
  All four items in that release are host-side reliability fixes with no MCP
  transport, registration, or pass-through-auth surface here — a Bash "task
  output swap refused (tasks dir moved or linked)" failure on some Macs, an
  "always allow" permission rule not saving in a project that has no
  `.claude/settings.local.json` yet, Remote Control sessions hosted by Claude
  Desktop or VS Code stalling for minutes after a tool finished when the
  connection to claude.ai was degraded, and background task notifications
  with very large failure output overflowing the API request size limit.
  None of them touches this server's HTTP/stdio transports, the
  `headersHelper` guidance in Quick Start/Troubleshooting, or MCP
  server-name handling — no docs or code changes follow from this bump.

### Changed
- **Cursor 3.11 (+2026-08-27):** advance `changelog_date` **2026-08-19 → 2026-08-27**; desktop **3.16.29 → 3.18.9**. Document Cloud Agent **Start from scratch** (no SCM), Origin **Create repo**, **browser port-forward preview**, and optional **Vercel publish**. No server-side change. Cursor-only.
- **Cursor 3.11 (+2026-08-19):** document native **CreateGoal** / **UpdateGoal** beside Agent Window `/goal` in Quick Start (no server change). Cursor-only.

### Added
- **OIDC trusted-publishing wiring for `@production-master/mcp` (dev#644).**
  `release.yml` now publishes the package on a `v*` tag via npm OIDC trusted
  publishing — `id-token: write` plus an in-job npm upgrade pinned to
  `^11.5.1` (mirrors `production-master`'s release train, dev#725; `@latest`
  is unbounded across majors and has broken this exact train before).
  Deliberately no `NODE_AUTH_TOKEN`: with a token also wired, a green publish
  would not distinguish OIDC actually working from the token quietly
  carrying it, so the migration could never be verified. A tag whose version
  doesn't match `packages/mcp-server/package.json` fails the release before
  any publish is attempted. This wires the release train only — it does not
  cut a release or perform a publish; that still needs the trusted publisher
  configured on npmjs.com for this package (owner-side) and an explicit tag
  push.

- **Cursor 3.11 (+2026-08-19):** advance `changelog_date` **2026-08-17 → 2026-08-19** (desktop **3.16.29** unchanged). Document cloud-agent **Subscriptions**, **Custom Modes**, **isolated-VM subagents**, Agent Window **`/goal`**, and **non-interruptive steering** in Quick Start. No server-side change (protocol boundary only). Cursor-only; other platform nightlies untouched.

### Added
- **One published package, not two (dev#701).** `@production-master/mcp-tool-router`
  is folded into `@production-master/mcp` and is no longer published. It existed
  only so that `@production-master/mcp` would resolve for an outside installer — a
  package serving a dependency graph rather than a user — which bought a second
  version cadence to keep in agreement for an audience that does not exist yet, and
  a way for someone to install a router version that does not match their server.
  Settled before the first registry write, because the asymmetry decides it:
  extracting a package later is routine, deprecating a published name is not.
  The relay keeps its module boundary as `packages/mcp-server/src/tool-router/` —
  one entry point (`index.ts`), nothing outside it importing `upstream.ts` or
  `config.ts` — so a later extraction stays cheap. It is deliberately **not**
  re-exported from the package's public `index.ts`: committing `requestUpstream` to
  the published API at first publish would recreate the compatibility obligation
  this removes. No behaviour change; the 26-test suite is unchanged and green.
- **Upstream relay hardening: one relay path, a real failure taxonomy, and a
  proven-non-leaking bearer (dev#644, AD-23).** Every `/v1/*` call now goes
  through a single `requestUpstream` in the relay module, which is
  where the pass-through-auth contract and the failure taxonomy are stated
  once instead of being restated by each of the twenty tools. Upstream
  failures are classified — `upstream_unauthorized`, `upstream_forbidden`,
  `upstream_not_found`, `upstream_rate_limited`, `upstream_failed`,
  `upstream_unreachable`, `upstream_invalid_response` — so a caller can tell
  "no such investigation" from "the service is down" without parsing prose.
  Documented for users in `docs/user/troubleshooting.md`.
- **Relay seam tests (`packages/mcp-server/src/relay.test.ts`).** Eight tests
  drive the real MCP SDK `Client` through the real HTTP transport and router
  against a stand-in upstream, asserting the three properties neither side
  can show alone: the caller's credential reaches upstream unmodified, it
  appears in no log line and no tool result even when the upstream echoes it
  back, and an upstream failure is distinguishable from a legitimate empty
  result. Suite is 26 tests (was 16).
- **`@production-master/mcp` is publishable.** It carries `repository`,
  `license`, `files`, `engines`, and `prepublishOnly`; it had `private: true`,
  which would have made `npm publish` a no-op. Its one-time dependency on a
  sibling workspace package — which could never have resolved for an outside
  installer — is gone with the consolidation above, so the published tarball
  is self-contained apart from real registry dependencies.

### Fixed
- **Removed internal identifiers left in this PUBLIC repo (Hard rule 15).** Four
  references named private-side things an outside reader cannot see and should not
  need: a private-repo source path in the `ToolCallResult` doc comment, a
  server-side signing-secret variable name in an `upstream.ts` comment, a private
  cockpit doc path in `AGENTS.md`, and a dead `CHANGELOG` link to engineering docs
  that PR #5 had already removed. Each is rewritten to state the contract or the
  rule in terms a contributor here can act on. `ip-guard` passed on all four: its
  denylist is a finite list of known spellings, so it reports that nothing on the
  list is present, not that nothing internal is.

- **`list_actions` no longer reports an upstream failure as an empty action
  list.** Any non-2xx from `/v1/actions` returned `{ items: [] }` with
  `ok: true`, making a broken, throttled, or unauthorised upstream
  indistinguishable from an investigation that genuinely has no actions. It
  now surfaces the failure. Covered by a regression test that was confirmed
  to fail against the old behaviour. The mirror-image case is handled too: a
  legitimate `204 No Content` stays an empty *success* rather than becoming a
  false alarm.
- **Transport-level failures no longer escape as raw throws.** A refused or
  unresolvable upstream rejected out of `fetch` and propagated through the
  tool handler as an SDK protocol error carrying an arbitrary message from a
  layer this server does not control. It is now caught and reported as
  `upstream_unreachable`, and the tool handler has a backstop so nothing
  escapes unclassified. A 2xx with a non-JSON body — a proxy answering
  instead of the API — is likewise a failure rather than an empty result.
- **The forwarded bearer cannot ride out inside an upstream error body.**
  Relayed upstream detail is scrubbed of the caller's token before it reaches
  a tool result or a log line, so an upstream that reflects the
  `Authorization` header into its own error output cannot leak the credential
  into a client transcript. Server error logs now record a failed request's
  method and path only, never the error object, which is where request
  headers could have been reachable.
- **Pass-through auth can no longer be shadowed by a caller-supplied header.**
  `requestUpstream` sets `authorization` last, so an `init.headers`
  `authorization` cannot displace the token the relay was handed — every one
  of the twenty tools reaches upstream through this one function and may pass
  headers of its own.

### Changed
- **Docs no longer say `@production-master/mcp-tool-contract` is
  "publication pending".** It is published on npm at `0.1.0` and is consumed
  from the public registry; the stale claim appeared in `README.md`,
  `AGENTS.md`, `.claude/rules/constraints.md`, and two user docs.

- **Troubleshooting: diagnostic-sharing note is version-scoped (Claude Code 2.1.234).**
  "Still stuck?" now notes that Claude Code 2.1.234 fixes MCP diagnostic output
  (`claude mcp list` output, session transcripts) that could previously leak
  secrets from a session on the client side. The server's own never-log rule for
  the forwarded bearer token is unaffected either way; redacting before sharing
  stays the rule, not a version-gated exception.

### Changed
- **Claude Code target bumped to 2.1.251** (from 2.1.247) in `.claude-code-version`.
  Reviewed the 2.1.248–2.1.251 delta for MCP-facing changes. One item bears
  directly on this server's documented connection flow and got a docs update:
  2.1.248 fixes MCP servers whose `headersHelper` supplies the `Authorization`
  header falling into OAuth discovery on a `401` instead of re-running the
  helper and retrying the call, as documented. This server's own auth is
  pass-through bearer, never OAuth — but `headersHelper` is the option this
  repo's own Quick Start recommends over a static `--header` bearer for
  minting short-lived tokens, and on a pre-2.1.248 client a `headersHelper`
  entry that legitimately needed a fresh token on a `401` could misfire into
  an OAuth flow this server never supports, instead of the helper simply
  running again. Quick Start and Troubleshooting now name the fix, so a
  `headersHelper` setup that seemed to dead-end into an OAuth prompt reads as
  a host-version answer, not a reason to fall back to a static bearer.
  Reviewed and not applicable: 2.1.248 also fixes a project `.mcp.json` entry
  that declares the claude.ai connector type being mis-filed under the
  trusted "claude.ai" heading in `/mcp` — this server's entries are plain
  `--transport http`/stdio registrations, never that connector type. From
  2.1.251: the `/mcp reconnect` error-message fix and the SDK MCP server
  handshake-timeout fix are both Remote Control- and Agent-SDK-embedded-server
  surfaces this repo doesn't have (it registers as an ordinary external
  server, not an SDK-hosted in-process one); the MCP-server-name sanitization
  improvement and the `/schedule` MCP-servers-can't-attach-to-cloud-routines
  message are host-side polish with nothing for this server to change; and
  the `claude mcp add --header`/`add-json` help-text fix is a CLI wording
  correction only. 2.1.249 and 2.1.250 shipped no itemized MCP-facing changes
  ("Bug fixes and reliability improvements" only for 2.1.250; 2.1.249 does not
  appear in the public changelog). Everything else in 2.1.248–2.1.251
  (`--restricted`, agent `cacheTtl`, self-hosted-runner flags, spend-limit and
  prompt-cache status-line fields, `claude --help` subcommands, model-switch
  hooks, Remote Control subagent streaming, and the large body of session-
  management/CLI/security fixes) is host- or client-side with no MCP
  transport, registration, or pass-through-auth surface here.
- **Claude Code target bumped to 2.1.247** (from 2.1.246) in `.claude-code-version`.
  Reviewed the single-version 2.1.247 delta for MCP-facing changes. One item
  concerns this server's own surface and got a docs-only update: Bedrock-,
  Vertex-, and Foundry-backed Claude Code sessions are now told by the host
  when an MCP server connection fails, matching what direct-Anthropic-API
  sessions already did — previously that failure was visible only in
  `claude mcp list`/`/mcp`, not to Claude itself mid-turn. Troubleshooting's
  Connectivity section now names the fix, since a failed `production-master`
  registration on one of those gateways read as Claude silently proceeding
  without the tools rather than acknowledging the gap. Reviewed and not
  applicable, all host- or client-side with no MCP transport, registration,
  or auth surface here: `SendFeedback` and its `feedbackDrafts` setting
  (feedback-report drafting, no server hook); `spinnerTipsOverride`'s
  `{id, text, cooldownSessions, priority}`/`tipsFile`/`label` additions and
  the new Bash-permission-prompt tip (terminal UI); `/claude-api cost-optimize`
  and the `/claude-api` skill's new Admin API coverage (Claude API spend and
  org administration, no relation to this server's own MCP surface or its
  npm-published tool contract); the arrow-key/Enter, Ctrl-shortcut, and mouse-
  report input fixes, `/terminal-setup`'s Zed keymap merge fix, and the
  terminal-hyperlink/PR-badge/peer-message-collapse UI changes (all terminal
  rendering); the sub-agent first-call-404 fallback and the hook/background-
  agent output-overflow and memory-growth fixes — this repo defines no
  `.claude/agents/` sub-agents and no hooks in `.claude/settings.json`, only
  the one build/test/lint skill; the plugin-marketplace character-hardening
  and version-less marketplace-cache-directory fixes — this repo ships no
  `.claude-plugin/` manifest, it is not a plugin; the self-hosted-runner
  session-status fix — `.github/workflows/claude.yml` runs on GitHub-hosted
  `ubuntu-latest` only, per this repo's own no-self-hosted-runner rule
  (`.claude/rules/constraints.md` §6); `/rename`, `/compact`, `/install-github-app`,
  background-session and Remote-Control fixes, the Sonnet 5 auto-compact
  window change, and the analytics/sign-in/gateway changes (host account,
  session-management, and CLI-UX surfaces with no MCP-facing effect).
- **Claude Code target bumped to 2.1.246** (from 2.1.245) in `.claude-code-version`.
  Reviewed the single-version 2.1.246 delta for MCP-facing changes. One item
  bears directly on this server's own failure taxonomy: before 2.1.246, an MCP
  tool call interrupted mid-flight by an incoming message in a headless or
  remote session could be reported to the client as "completed with no
  output" — indistinguishable from a legitimate empty success — instead of an
  explicit interrupted error. That is exactly the ambiguity this server's own
  relay design refuses to allow (an upstream failure is never reported as an
  empty-but-successful result; see `upstream.ts`), so Troubleshooting now
  names the fix: a `production-master` tool call that "succeeded with
  nothing" in a headless/CI run on a pre-2.1.246 client may have actually been
  interrupted, not genuinely empty. Also documented: 2.1.246 further hardens
  non-interactive (`-p`/SDK/cloud) sessions by auto-continuing a response cut
  off mid-stream by a server error, connection loss, or stall, complementing
  the 2.1.243 dropped-connection reconnect fix already on record. Reviewed and
  not applicable: the fix for MCP tool arguments sent as JSON strings when a
  parameter's schema is empty (`{}`) — every tool here takes its schema from
  `@production-master/mcp-tool-contract`'s Zod definitions, none of which
  serialize to a bare `{}`; the fix for `requiresUserInteraction` tools
  offering an ignored "don't ask again" option — this server declares no tool
  with that flag, all twenty are plain relay calls; and the fix scoping
  telemetry/metrics credentials to their own gateway host — this server sends
  no telemetry to Anthropic. Everything else in 2.1.246 (Bash wildcard
  warnings, `/permissions` Auto mode tab, `/cd` live-reload, plugin/keybinding
  fixes, `/code-review` and `/goal` scheduling changes) is host- or
  editor-side and touches none of this server's transport, registration, or
  auth surfaces.
- **Claude Code target bumped to 2.1.245** (from 2.1.241) in `.claude-code-version`.
  Reviewed the 2.1.242–2.1.245 delta for MCP-facing changes. One item concerns
  this server's own surface and needed a docs-only update: 2.1.243 fixes remote
  MCP servers in non-interactive (`claude -p`) and SDK sessions never
  recovering after a dropped connection — they now reconnect automatically or
  report as failed instead of hanging silent. This server's Streamable HTTP
  transport is exactly the kind of remote MCP connection that regression
  affected, so Troubleshooting now names the fix so a stale-looking headless
  or SDK integration on an older Claude Code reads as a host-version answer,
  not a server bug. Also reviewed from 2.1.243: the `managed` marker `/mcp`
  and `/plugins` now show for claude.ai connectors whose auth is managed by
  an organization — noted in passing in Usage's bearer-token section, since
  it's a client-side display detail with no effect on this server's own
  pass-through behavior; and the fix for MCP sign-in from the desktop app
  failing with "Invalid redirect URI" on servers supporting client ID
  metadata documents (e.g. Linear) — not applicable, since this server uses
  pass-through bearer auth, never MCP OAuth or dynamic client registration
  (same distinction already on record in Troubleshooting's 401 section).
  2.1.242 and 2.1.244 shipped no separately documented changes, and 2.1.245
  shipped only a Linux-glibc-2.44 Claude Code startup crash fix — a host
  binary issue with no MCP-facing surface. Everything else in 2.1.242–2.1.245
  (auto mode, `/resume`, Remote Control, cross-session messaging, VS Code,
  billing/settings surfaces) is host- or client-side and touches none of this
  server's transport, registration, or auth surfaces.
- **Claude Code target bumped to 2.1.241** (from 2.1.238) in `.claude-code-version`.
  Reviewed the 2.1.239–2.1.241 delta for MCP-facing changes; none touch this
  server's transport, registration, or pass-through-auth surfaces, so no
  server-side or docs change was needed. 2.1.239's items are all host- or
  billing-side: the 1.1x US-only-inference cost premium for data-residency
  workspaces (`/cost`, status line, `--max-budget-usd`), a one-time
  fullscreen-renderer offer on Bedrock/Vertex/Foundry, a `/claude-api upgrade`
  helper that migrates *Python* projects off the `anthropic` 0.x SDK (this repo
  ships a TypeScript server and no Python client, so it's not applicable),
  `name@synced` labeling for plugins synced from claude.ai, a WebFetch
  cache-duration fix (15 minutes, was session-lifetime), a cloud-session
  idle-worker-restart/plan-mode fix, and Windows cross-session
  `SendMessage`/`ListAgents` parity — none of which is an MCP transport,
  registration, or auth surface. 2.1.240 and 2.1.241 each ship only as "Bug
  fixes and reliability improvements," with no itemized detail in the public
  changelog; neither release note names an MCP-protocol, transport, or
  pass-through-auth change, so there is nothing to act on beyond the version
  bump itself. Unlike the 2.1.236–2.1.238 bump below, this delta produced no
  docs change either — 2.1.238's `headersHelper` note in
  `docs/user/quick-start.md` remains current, since nothing in 2.1.239–2.1.241
  alters `headersHelper` or any other documented connection flow.
- **Claude Code target bumped to 2.1.238** (from 2.1.235) in `.claude-code-version`.
  Reviewed the 2.1.236–2.1.238 delta for MCP-facing changes. Two items concern this
  server's own surfaces and needed no server-side change after review: 2.1.238 fixes
  stdio MCP servers receiving a `server/discover` request before `initialize`, which
  used to force a "lazy" server to start its backend on every session open — this
  server has no eager backend connection on either transport (each tool call reaches
  the hosted service independently, lazily, per call), so the bug never had a
  symptom here, on any version. 2.1.238 also fixes MCP elicitation dialogs going
  blank for URLs over 4,096 characters; this server registers no elicitation, so it
  is not applicable. One item is genuinely useful to document: 2.1.238 tightens
  `headersHelper` — a project `.mcp.json` `headersHelper` now requires that folder's
  trust dialog to have been accepted (including under `claude -p`), and it runs
  without inherited shell credential env vars (user/managed/claude.ai-scope helpers
  now run from the Claude config dir instead). `headersHelper` mints the
  `Authorization` header via a command instead of a static value, which is a better
  fit for this server's bearer-token model than pasting a long-lived token into
  `--header`; noted as an option in `docs/user/quick-start.md` alongside the existing
  `--header` flow, with the 2.1.238 trust-dialog and env-var-scoping behavior stated
  so it matches what a reader hits in practice. The remaining 2.1.236–2.1.238 items
  (a `keybindingFlavor` setting, `ANTHROPIC_DEFAULT_MODEL`, `notify_when_idle` for
  cross-session `SendMessage`, the built-in "Concise" output style, self-hosted-runner
  and plugin-marketplace flags, prompt-cache/rendering/sandbox fixes) are host- or
  editor-side with no MCP transport, registration, or pass-through-auth surface, so
  they need no change here.
- **Claude Code target bumped to 2.1.235** (from 2.1.234) in `.claude-code-version`.
  The 2.1.235 delta contains nothing MCP-facing: it's editor/host-side polish —
  an optional `spellcheck` setting (`aspell`/`hunspell`/`ispell`), lower
  memory/CPU for background cloud sessions, reworded permission dialogs with a
  "don't ask again" option, faster-failing embedded `grep` on pathological
  patterns, `SendMessage` rejecting oversized messages upfront instead of
  silently dropping them, and a `/config` context-limit indicator when
  auto-compact is off — plus fixes for prompt-cache invalidation on language
  server disconnect, `Shift+Tab` in permission prompts over-granting
  session-wide permissions, the `Agent` tool's `subagent_type` error
  reporting, and assorted rendering glitches (nested markdown lists, notebook
  cell dialogs, slash commands mid-stream). None of it touches the documented
  `claude mcp add` registration flows, the MCP v2 transport, or the
  pass-through-auth design, so no server-side or docs change is required.
- **Claude Code target bumped to 2.1.234** (from 2.1.233) in `.claude-code-version`.
  The 2.1.234 delta's one MCP-facing item is a fix for MCP diagnostic output
  leaking secrets on the client side — directly relevant context for a server
  whose own hard rule is to never log or persist the forwarded bearer token (see
  `AGENTS.md` §Hard constraints and `.claude/rules/constraints.md`). The fix
  is entirely host-side: Claude Code's own diagnostic surfaces no longer risk
  leaking session secrets, which makes sharing `claude mcp list` output or a
  transcript when filing a Troubleshooting issue safer on 2.1.234+ than before —
  this server never had the leak (it never logs the token on any version), but
  the guidance to redact before sharing is now noted as belt-and-suspenders
  rather than the only safeguard. Documented in `docs/user/troubleshooting.md`
  (Still stuck?). Everything else in the delta is host-side with no MCP
  transport, registration, or auth surface: `CLAUDE_CODE_PROJECT_DIR_NAME`
  (per-project transcript directories), the `selection:clear` keybinding, the
  GitLab MR footer/statusline badge, auto-continue on usage-limit reset,
  account-email-only session identification, Windows NT-namespace path-read
  hardening, Remote Control cross-session/org fixes and permission/model/effort
  sync, `SendMessage`/`ListAgents` session-list fixes, transcript-markdown and
  error-message polish, the claude-api skill's context-size reduction,
  `/permissions` and `/add-dir` usable while Claude is working, `/goal`
  (`GOAL_CHECKIN_MINUTES`), removal of the "Default teammate model" setting,
  and background-task notifications moving to system-reminders — none touch the
  documented `claude mcp add` registration flows or the pass-through-auth
  design.
- **Cursor desktop 3.16.29 + Origin CLI/integrations:** re-pin desktop/`validated_against` **3.16.17 → 3.16.29** (stable download line 2026-08-18; no separate feature write-up). Document Origin CLI, agent-created Origin repos, and Origin↔Automations/Cloud Agents / apps integrations. Feature/date pins stay **3.11** / **2026-08-17**.
- **Cursor Origin + Builds default (2026-08-17).** Documented [Origin](https://cursor.com/docs/origin) (early-beta Cursor git forge; GitHub remains canonical for this public MCP server) and flipped Cloud Agent Builds language to **now default**. Pin bump: `changelog_date` **2026-08-13 → 2026-08-17**; feature **3.11** / desktop **3.16.17** unchanged.
- **Cursor Grok 4.6 + Builds T-1 readiness (2026-08-16).** Quick Start notes Grok 4.6 for long-running MCP debugging and T-1 Builds checklist before **2026-08-17** default. Pins stay **3.11** / **2026-08-13** / desktop **3.16.17**.
- **Cursor desktop 3.16.17 + Builds skipped/staleness docs.** Desktop pin **3.15.19 → 3.16.17**; Quick Start notes Builds Skipped checks, 24h staleness default, and install/start/terminals. Feature/date pins stay **3.11** / **2026-08-13**.
- **Cursor Builds Aug-17 readiness + CLI steer/`/goal`.** Quick Start notes enable-Builds-now (default **2026-08-17**), team/environment secrets for install, and CLI steer + durable `/goal` for local `agent` debugging (no server change). Pins stay **3.11** / **2026-08-13** / desktop **3.16.17**.
- **Cursor CLI Aug 11 tip.** Quick Start notes sticky skills + CLI plugin-hooks execution for local `agent` debugging (no server change).
- **Cursor currency (changelog through 2026-08-13 — Cloud Agent Builds).** `.cursor-version` keeps feature **3.11** / desktop CLI **3.16.17** and advances `changelog_date` to **2026-08-13**. Quick Start documents Cloud Agent Builds for faster MCP/server validation boots.
- **Cursor currency (desktop 3.16.17; Automations memory-file delete noted).** `.cursor-version` keeps feature **3.11** / **2026-08-03** and records `desktop_cli: 3.16.17`. Docs note Agent Plugins + desktop `workspaceOpen`.

### Added
- **MCP tool contract wiring and both transports implemented (dev#643, AD-23).**
  The relay module (`packages/mcp-server/src/tool-router/`) maps all 20
  `investigation.*` tools from the shared
  `@production-master/mcp-tool-contract` package onto the hosted `/v1/*` REST API,
  forwarding the caller's bearer opaquely and making no scope decisions of its own
  (AD-23 §5). `packages/mcp-server` (published as `@production-master/mcp`, CLI
  `production-master-mcp`) registers those tools on a real `McpServer` and serves
  them over both the Streamable HTTP transport (`POST /mcp`, stateless, one bearer
  per request from `Authorization`) and stdio (one bearer for the process's whole
  run, from `PM_SESSION_JWT`) — the two transports share one tool-registration
  function so they cannot drift. Seam-tested with the real MCP SDK `Client` against
  both transports (HTTP over a real socket; stdio spawning the real built binary),
  round-tripping through a stand-in `/v1/*` server — not a mock of the router's own
  schema. `@production-master/mcp-tool-contract` is published to public npm as
  `0.1.0` (owner-gated first publish, service#941); this PR depends on it as a
  normal npm dependency and does not redefine its schemas locally, per this repo's
  `AGENTS.md`.
- **`.codex-version` — tracked Codex target release (0.147.0).** New root marker
  recording the latest Codex release this server targets, mirroring
  `.claude-code-version`, so supported-client updates are diffable and automatable.
  Compatibility scope: nothing in the 0.147.0 delta changes the documented
  `.codex/config.toml` stdio registration or the pass-through-auth design. Its one
  protocol-facing item — an **opt-in** MCP 2026-07-28 protocol — is opt-in on the
  host side and is noted here as a future consideration, not adopted: `packages/`
  is still empty, so there is no server implementation to negotiate it. This is a
  review of the release notes, not an end-to-end host test.

### Changed
- **Cursor target pinned to 3.11** (changelog covered through **2026-08-03**) via
  new root [`.cursor-version`](.cursor-version). The 3.11 delta was reviewed against
  the documented `.cursor/mcp.json` HTTP registration and the pass-through-auth
  design and needs no server-side change. The README badge row tracks *validation*,
  so Cursor's badge stays `pending` — nothing here is an end-to-end host test, and
  no platform has cleared that axis. Quick Start documents Customize-page MCP
  management (3.9+) and Team MCP / team-marketplace distribution with org-group
  access (3.10+) for the HTTP transport.
- **Cursor working tips** — side chats (3.11) for transport/auth debugging; Automations
  (3.8) for CI / `ip-guard` triage with optional computer-use demos; Inbox
  **multi-PR sessions** (2026-07-29).
- **Claude Code target bumped to 2.1.233** (from 2.1.232) in `.claude-code-version`.
  The 2.1.233 delta's one MCP-facing item bears directly on this server's own
  transport: before 2.1.233, an MCP v2 connection could have its
  subscriptions/listen stream **endlessly reopened by the client on serverless
  hosts** instead of settling after a normal reconnect, producing sustained
  connection churn against a Streamable HTTP endpoint like `<server-url>/mcp`
  rather than a one-off retry. Anyone running this server (or a fork of it)
  behind a serverless runtime who sees an unexplained burst of `/mcp`
  reconnects or elevated invocation counts from a Claude Code client should
  read that as this client bug, not a server defect — updating to 2.1.233+
  is the fix, not touching the server. Documented in
  `docs/user/troubleshooting.md` (Connectivity). The rest of the delta is
  host-side with no MCP transport, registration, or auth surface: GitLab
  merge-request URL support for `--worktree` / `claude agents` is dev-tooling
  UI; the opt-in `forward_user_identity` apps-gateway setting is model-gateway
  spend attribution; the opt-in Bash memory-cgroup support and
  `CLAUDE_CODE_WEBFETCH_CACHE_TTL_MS` are sandbox/tool-execution knobs
  unrelated to MCP; and the Notification-hook fix concerns permission-prompt
  hooks in Claude Desktop/VS Code, not tool calls to this server.
- **Claude Code target bumped to 2.1.232** (from 2.1.231) in `.claude-code-version`.
  The 2.1.232 delta needs no server-side change, but one client-side fix is worth
  a troubleshooting note, now added: before 2.1.232, an MCP server that failed to
  answer — or answered with a malformed reply to — Claude Code's protocol-version
  probe left the client hanging for the full 30-second connect timeout before
  reporting failure; on 2.1.232+ the failure surfaces immediately with error text
  in `claude mcp list`. Documented in `docs/user/troubleshooting.md` (Connectivity)
  so a "registration hangs ~30s then fails" symptom is read as a client-version
  answer, not a server bug. Rest of the delta reviewed and not applicable: the
  GitLab token-redaction families and `glab` credential protections concern the
  host's own shell/credential hygiene, not the pass-through bearer design (this
  server's tokens are never GitLab-shaped and never logged either way); GitLab
  plugin-marketplace sources, marketplace settings aliases
  (`additionalMarketplaces`/`allowedMarketplaces`), and the
  `/plugin install plugin@marketplace` refresh concern plugin distribution, which
  this server does not use (it registers via `claude mcp add`, `.cursor/mcp.json`,
  or `.codex/config.toml`); and the session-naming/`@`-mention, subagent-forking,
  Remote Control, gateway-overlay, and sandbox `ripgrep`-override changes are all
  host-side with no MCP transport, registration, or auth surface.
- **Claude Code target bumped to 2.1.231** (from 2.1.228) in `.claude-code-version`.
  The 2.1.229 + 2.1.231 delta (no 2.1.230 entry was published) needs no server-side
  change — the entries closest to this server's domain are the two MCP OAuth fixes
  (2.1.229 uses `127.0.0.1` instead of `localhost` in redirect URIs for strict
  authorization servers; 2.1.231 fixes a redirect-URI mismatch for servers with
  pre-registered OAuth clients, such as Slack), and both concern OAuth-flow MCP
  servers on the client side. This server deliberately has no OAuth surface: auth
  is a pass-through bearer header, exactly as quick-start documents, so nothing
  here changes and the fixes simply make Claude Code a better-behaved client for
  *other* servers registered alongside this one. Also reviewed: 2.1.229's SSE
  keepalive pings apply to Claude Code's own model-gateway streaming (Vertex and
  Bedrock upstreams), not to MCP Streamable HTTP transports, and the
  self-hosted-runner `managed-mcp.json` fix (server-delivered MCP servers are now
  skipped with a warning instead of exiting at startup) is host-side runner
  behavior. The rest of the delta (terminal rendering and crash fixes, plugin
  marketplace `command` sources, `/commit-push-pr` auto-approval tightening) has
  no MCP transport, registration, or auth surface.

- **Claude Code target bumped to 2.1.228** (from 2.1.226) in `.claude-code-version`.
  The 2.1.227 + 2.1.228 delta needs no server-side change — nothing in it touches
  MCP transport, registration, or the pass-through-auth design this server
  documents. Reviewed against this repo's surfaces: the 2.1.227
  `claude-code-action` fix (Bash commands failing when `allowed_non_write_users` is
  set on GitHub-hosted runners) does not affect `.github/workflows/claude.yml`,
  which gates by author association and never sets that input; 2.1.228's
  duplicate deferred-tools reminder fix is host-side and this server's tools were
  never affected differently either way; and 2.1.228's Vertex AI credential
  fail-fast concerns the host's own model credentials, not MCP bearer tokens —
  a Production Master tool-call 401 still means the service token, as
  troubleshooting already states. The rest of the delta (self-hosted-runner,
  Remote Control, and cross-session-messaging fixes, a Write-tool rule change for
  newer models, UI polish) is host-side with no server surface.

- **Claude Code target bumped to 2.1.226** (from 2.1.224) in `.claude-code-version`.
  The 2.1.225 + 2.1.226 delta needs no server-side change: 2.1.226 is fix-only
  ("bug fixes and reliability improvements"), and 2.1.225's two auth fixes are
  client-side and produce 401s *elsewhere in the same session* that read like
  server auth failures, so troubleshooting's 401 section now lists both to be
  ruled out while keeping token validation as the answer to a Production Master
  tool-call 401 — neither can cause one. The macOS keychain-timeout bug hit **MCP
  OAuth** servers, and this server uses pass-through bearer auth; co-registered
  OAuth servers 401ing alongside it is the shared symptom that points at the host.
  The headless (`claude -p`) bug swapped a long-lived `CLAUDE_CODE_OAUTH_TOKEN`
  for a short-lived one, and that credential authenticates Claude Code itself to
  Anthropic — this server never sees it. The registration flows (`claude mcp add
  --transport http` / stdio) and the pass-through design are unchanged.

- **Claude Code target bumped to 2.1.224** (from 2.1.223) in `.claude-code-version`.
  The 2.1.224 delta is MCP-facing for once: it fixes MCP tools that connect
  mid-turn being deferred for tool search without their names announced to the
  model (a "connected but the model can't see the tools" symptom that reads like
  a server bug), surfaces sandbox violation details in Bash tool results, and
  adds sandbox credential-masking options for keeping tokens out of what the
  model sees. All are host-side; the registration flows (`claude mcp add
  --transport http` / stdio) and the pass-through-auth design are unchanged and
  no server-side change is required. Troubleshooting and Usage now reference
  these where they affect diagnosis (see Added below).

- **Claude Code target bumped to 2.1.223** (from 2.1.222) in `.claude-code-version`.
  The 2.1.223 delta contains nothing MCP-facing: its fixes are host-side
  (permission-prompt spoofing, a Bash permission bypass, a workflow-script sandbox
  escape, gateway model-discovery and `modelOverrides` corrections) and its one
  behavior change relevant to clients — `/review` becoming an alias of
  `/code-review` — touches no documented flow here. The registration flows
  (`claude mcp add --transport http` / stdio) and the pass-through-auth design are
  unaffected; no server-side change required.
- **Claude Code target bumped to 2.1.222** (from 2.1.220) in `.claude-code-version`.
  Troubleshooting's headless (`claude -p`) guidance now covers the 2.1.221 fix for
  `--mcp-config` servers not being connected before the first turn in print mode —
  the failure mode where a first-turn tool call is emitted as literal text, which
  reads like a server bug and isn't one. The 2.1.222 delta is client-side fix-only
  for MCP servers: tool errors are now shown for tools that disappear locally
  (e.g. after a server is removed mid-session), and `/usage` no longer
  overattributes usage to MCP servers — both are host fixes needing no
  server-side change; the documented registration flows are unchanged.

### Added
- **Troubleshooting: "connected but no tools" mid-turn case is version-scoped (Claude Code 2.1.224).**
  The transport-mismatch section now separates the config-shape cause from the
  Claude Code pre-2.1.224 bug where a server connecting mid-turn had its tools
  deferred for tool search without their names ever announced to the model — a
  symptom that reads like a server-side tool-listing failure and is fixed by
  updating the client. Connectivity guidance also notes that since 2.1.224
  sandbox violation details appear in Bash tool results, so a sandboxed `curl`
  probe of `<server-url>/mcp` that hits sandbox policy no longer masquerades as
  a generic network failure.
- **Usage: sandbox credential-masking note for the bearer token (Claude Code 2.1.224).**
  The bearer pass-through section now points users who keep their token in an
  env var and call the endpoint from sandboxed commands at 2.1.224's masking
  options (`extract`/`onExtractNoMatch`, `decode: "jwt"` with `maskClaims`),
  including their constraints: they require `network.tlsTerminate` and are
  honored only from user, managed, or `--settings` settings.
- Server packages under `packages/*` (populated via subsequent PRs).
- **Troubleshooting: diagnose connections with `claude mcp list` (Claude Code 2.1.219).**
  The connectivity section now leads with Claude Code's improved failure output —
  HTTP status and error text per failing server entry, warnings for hidden
  leading/trailing whitespace in MCP config values (a classic cause of a
  "looks right but fails" bearer header), and the headless `mcp_server_errors`
  init field for CI checks that the server registered cleanly.
- **`.claude-code-version` — tracked Claude Code target release (2.1.220).** New root
  file recording the latest Claude Code release this repo targets as an MCP client
  host, so version-support updates are diffable and automatable. Reviewed the Claude
  Code 2.0.0 → 2.1.220 changelog for MCP-facing changes: the documented registration
  flows (`claude mcp add --transport http` / stdio) are unchanged, and client-side
  improvements (capability-discovery retries, `claude mcp login`/`logout`, headersHelper
  re-auth on 401/403) require no server-side changes to the planned pass-through-auth
  design.

## Initial scaffold - 2026-07-13

### Added
- Initial public scaffold of the MCP server repository: README, documentation tree, contributing guide, and CI.
- Documented the standard-MCP-server-over-hosted-service architecture: Streamable HTTP (`POST /mcp`) and stdio transports, opaque bearer pass-through, tool schemas from `@production-master/mcp-tool-contract`.
- Empty npm workspaces layout (`packages/*`) ready to be populated.

[Unreleased]: https://github.com/ProductionMasterAI/production-master-mcp/compare/v0.1.4...HEAD
[0.1.4]: https://github.com/ProductionMasterAI/production-master-mcp/releases/tag/v0.1.4
[0.1.3]: https://github.com/ProductionMasterAI/production-master-mcp/releases/tag/v0.1.3
[0.1.2]: https://github.com/ProductionMasterAI/production-master-mcp/releases/tag/v0.1.2
[0.1.1]: https://github.com/ProductionMasterAI/production-master-mcp/releases/tag/v0.1.1
[0.1.0]: https://github.com/ProductionMasterAI/production-master-mcp/releases/tag/v0.1.0

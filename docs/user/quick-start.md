# Quick Start

Connect an MCP client to `production-master-mcp` and drive the Production Master tool set. Two ways in, matching the two transports: **HTTP** (point a client at the server endpoint) or **stdio** (run the server locally as a subprocess of your client).

> **Prerequisites:** Node.js 22, an MCP-capable client, and a Production Master token (your client sends it; the server forwards it opaquely upstream).

> **Status:** the server package (`@production-master/mcp`, launched as `production-master-mcp`) is published on npm, so `npx -y @production-master/mcp` works. A public hosted endpoint is not announced yet. For Option A, run the server yourself with `--http`, or deploy it ([Deploy on Cloud Run](../deploy/cloud-run.md)), and use that address as `<server-url>`.

## Option A — connect over HTTP (`POST /mcp`)

Point your MCP client at the server's HTTP endpoint and pass your token as a bearer header. The server forwards that token to the hosted service and stores nothing.

### Claude Code

```
claude mcp add --transport http production-master <server-url>/mcp \
  --header "Authorization: Bearer <your-token>"
```

> **Avoiding a long-lived token in your config:** `--header` above stores the raw bearer
> in your MCP client config. Claude Code's `headersHelper` mints the `Authorization`
> header at connect time instead by running a command you supply — useful if you'd
> rather mint a short-lived Production Master token than paste a static one. Since
> Claude Code 2.1.238, a `headersHelper` configured in a project `.mcp.json` requires
> that project's trust dialog to have been accepted first (including under `claude -p`),
> and it runs without your shell's inherited credential env vars — user-, managed-, and
> claude.ai-scope helpers run from the Claude config dir instead. Before Claude Code
> 2.1.248, a `headersHelper`-minted `Authorization` header that drew a `401` from this
> server (for example because the minted token had expired) could send the client into
> OAuth discovery instead of simply re-running your helper for a fresh token — a flow
> this server, being pass-through-bearer only, never supports. On 2.1.248+ a `401`
> re-runs the helper and retries the call, as documented. See Claude Code's MCP docs
> for `headersHelper` syntax.
>
> **Simpler option for a static token: a `${VAR}` placeholder, now safe to use.**
> If your Production Master token doesn't need per-connection minting, you don't need
> a `headersHelper` script at all — reference an environment variable instead of a
> literal secret in the header value:
>
> ```
> claude mcp add --transport http production-master <server-url>/mcp \
>   --header "Authorization: Bearer \${PM_SESSION_JWT}"
> ```
>
> Claude Code expands `${VAR}` from the environment when it connects, so the token
> itself never lands in `.mcp.json` or shell history. Before Claude Code 2.1.268, a
> secret resolved this way could still leak in plaintext in `/mcp` server details,
> `claude mcp list`/`get` output, and MCP login error text — the placeholder syntax
> hid the token from the config file but not from the client's own diagnostics. On
> 2.1.268+, those surfaces redact a `${VAR}`-resolved value the same way they already
> redact a literal one. If you're on an older Claude Code, prefer `headersHelper`
> above, or avoid running `claude mcp list`/`/mcp` where the output might be shared,
> until you update.

> **Organization-wide rollout without per-user `claude mcp add` (Claude Code 2.1.259+).**
> An admin can push `production-master` to every user centrally instead of each
> engineer running the command above, via the managed `managedMcpServers` setting —
> same entry shape as `.mcp.json`:
>
> ```jsonc
> {
>   "managedMcpServers": {
>     "production-master": {
>       "type": "http",
>       "url": "<server-url>/mcp",
>       "headers": { "Authorization": "Bearer <your-token>" }
>     }
>   }
> }
> ```
>
> Only the HTTP transport qualifies: `managedMcpServers` entries are HTTP/SSE only —
> one that names a launch command (the stdio option below) is skipped. If your org
> also relies on an MCP allow/deny list, note the 2.1.259 semantics change:
> `allowedMcpServers` now governs only user-added entries, so a `managedMcpServers`
> entry loads regardless of it — use `deniedMcpServers` if you need this deployment
> to stay blockable. See [Troubleshooting → Connectivity](troubleshooting.md#connectivity)
> for the enterprise allow/deny note.
>
> **A misspelled field in that entry used to fail silently — fixed in 2.1.260.** Before
> Claude Code 2.1.260, a Claude apps gateway `desktop` policy that misspelled a field
> inside a nested `managedMcpServers` (or `orgPluginSettings`) object could be deployed
> without the typo being caught, leaving the rollout quietly misconfigured instead of
> reaching every user as intended. On 2.1.260+ the gateway refuses to start and names
> the offending field instead. If you push the `production-master` entry above via
> `managedMcpServers`, a typo in it now surfaces at gateway startup rather than as a
> silent no-op for whoever it failed to reach.

> **Packaging this entry inside your own internal plugin? Mind the 2.1.316 `headersHelper` env-var bug.** The `headersHelper` and `managedMcpServers` setups documented here are both plain `.mcp.json` / gateway-pushed entries — this repo ships no `.claude-plugin/` manifest of its own, so neither documented path is affected. But if your organization wraps this server's config in its own internal Claude Code plugin for distribution and that plugin's `headersHelper` script runs with a credential-named environment variable (one whose name contains something like `TOKEN` or `KEY`) set to a switch value such as `1`, versions before 2.1.316 could hand that script a corrupted `CLAUDE_PLUGIN_ROOT` and server URL. Update to Claude Code 2.1.316+ before shipping a plugin-bundled `headersHelper` this way.

> **VS Code (Claude Code 2.1.261+):** the MCP servers dialog gained an **Add server**
> form and a **Remove** action, so this HTTP entry can be added (or removed) from
> inside the IDE without editing a settings file by hand — the same entry shape as
> above, filled into the form instead of pasted as JSON.

### Cursor

Add to `.cursor/mcp.json` in your project (or your global Cursor config), or manage
the same entry from Cursor's **Customize** page (3.9+):
For long local `agent` smoke runs against this server, Cursor CLI **2026-11-17** supports persistent sessions (`agent persist` / `/detach` / `agent persist attach`) so a dropped terminal does not kill the MCP client mid-check. Desktop pin **3.27.12** (feature changelog still **3.11** through **2026-10-16**; [IDE 3.26/3.27 notes](https://cursor.com/docs/release-notes/ide): resumable agents after extension-host crash; sticky Always Run with `permissions.json`; `parent_agent_id` on subagent hooks; Mermaid preview controls).


```jsonc
{
  "mcpServers": {
    "production-master": {
      "url": "<server-url>/mcp",
      "headers": { "Authorization": "Bearer <your-token>" }
    }
  }
}
```

> **Teams / Enterprise (Cursor 3.10+):** admins can configure this HTTP MCP once as a
> Team MCP and distribute it via a team marketplace (Dashboard → Integrations & MCP),
> including org-group access controls. Members then install the approved server without
> copying bearer headers by hand. Cursor pin: [`.cursor-version`](../../.cursor-version)
> (`3.11`, changelog through 2026-10-16).
>
> **Working tips:** feature pin **3.11** / **2026-12-07**. **Multiplayer Agents (2026-12-07)** — team service accounts on shared surfaces; register this server as team/environment MCP (personal MCP/skills no longer load). **Voice Chat (2026-11-06)** — optional operator steer; no MCP registration change (≠ dictation). **Live Apps (2026-11-05)** — orthogonal to this MCP transport. **Desktop 3.34.14.** **Agent SDK GA (2026-10-20)** (`@grok/agent-sdk`) — optional bots may call this MCP / hosted API only; never reimplement investigation logic here. **Cloud Agent canvases / Environments API / Remote Control (2026-10-16).** Date-only changelog through 2026-12-07: Multiplayer Agents, shareable canvases, Environments API beta, 300-repo envs, Origin App Marketplace (2026-10-13), Remote Control for local agents (2026-10-06). No MCP registration change for this server. **Desktop 3.34.14:** put this MCP server on the team/org **MCP allowlist** (import/export supported); Origin MCP is at `api.origin.cursor.com/mcp` if mirroring via Origin; prefer **service tokens** for Cloud Agent / Automation clients that call the hosted service. **Security Review + Rollouts (2026-09-23):** Automations bots + `/review-security` ([docs](https://cursor.com/docs/security-agents)). **2026-09-10:** Cursor **Projects** (coordinator + shared context + subscriptions) for multi-week MCP/platform work; keep transport debugging in ordinary Agent chats. **2026-09-02:** Self-Hosted Machines (My Machines / Team Pools / partner sandboxes) + computer use on Linux/Mac — **not** GHA self-hosted runners; this public MCP repo stays on `ubuntu-latest`. **2026-08-27:** Cloud Agents can **Start from scratch** without a connected SCM, save via Origin **Create repo**, use **browser port-forward preview**, and optionally **Vercel publish**. **2026-08-19:** Cloud Agents gain **Subscriptions** (auto-subscribe to PRs they open), **Custom Modes** (⌥⏎ skill→mode), **subagents on isolated VMs**, Agent Window **`/goal`** (native **CreateGoal** / **UpdateGoal**), and **non-interruptive steering**. **Origin** (2026-08-17, early beta) can mirror this public GitHub repo for browse/PR in Cursor; use the [Origin CLI](https://cursor.com/docs/origin/cli) for clone/push/pull; agents can [create Origin repos](https://cursor.com/docs/origin/create-repository); connect [Automations / Cloud Agents](https://cursor.com/docs/origin/integrations) and apps (Vercel / Depot / Buildkite) from repo settings. GitHub stays the install/CI source of truth ([docs](https://cursor.com/docs/origin)). Cursor CLI **Aug 11** sticky skills (Option+Enter), steer-while-running (Enter / Enter-again), optional durable `/goal` (gated), and installed-plugin hooks execution apply when debugging this server via `agent` / desktop CLI; no MCP-side change required. Prefer **Grok 4.6** for long-running transport debugging and multi-step validation ([announcement](https://cursor.com/blog/grok-4-6)); Router Balance for routine MCP edits. **Cloud Agent Builds (2026-08-13; now default as of 2026-08-17)** warm environment install snapshots — confirm a successful Build + team/env secrets so MCP/server validation boots faster; put durable deps in `install`, fresh services in `start`; use **team/environment secrets** for private-registry install credentials; Skipped recurring Builds are healthy; **Staleness threshold** defaults to **24h** (`0` = always pull); phases: `install` / `start` / `terminals`. Optional desktop `workspaceOpen` hook can return `pluginPaths`. Cursor loads [Agent Plugins](https://agent-plugins.org) alongside Cursor Plugins. Use a side chat (`/side` / `/btw`, 3.11) to debug transport shape
> or bearer headers without interrupting the main session. Cursor Automations (3.8,
> `/automate`) can **delete memory files** from the UI (or when prompted) and can triage **Workflow run completed** failures (including `ip-guard`)
> and open a fix PR; computer use is available when you want a demo artifact.
> **Inbox multi-PR sessions (2026-07-29):** when one chat opens several related PRs,
> open every PR from the session — not only the last.

### Any MCP client

Give it the endpoint `<server-url>/mcp` and an `Authorization: Bearer <token>` header. That is the whole contract.

## Option B — run over stdio (local)

Run the server as a local subprocess of your client instead of hosting it.

### Claude Code

```
claude mcp add production-master --env PM_SESSION_JWT=<your-token> -- npx -y @production-master/mcp
```

> **Headless / CI: make sure this server is registered before a tool-dependent prompt (Claude Code 2.1.274+).**
> `claude -p` and other one-shot runs spawn the `production-master-mcp` subprocess and can only
> use its tools once startup has finished. A cold `npx -y @production-master/mcp` install on every
> job (no npm cache) is often the slowest part of that startup. Do **not** cap the wait at 15s or
> set `CLAUDE_CODE_MCP_STARTUP_WAIT_MS=0` for a prompt that needs these tools: a one-shot `-p` has
> no later turn, so the job can finish as if the tools were absent.
>
> Prefer, in order:
>
> 1. **Preinstall or cache the package** so stdio startup is a process launch, not an npm
>    download — e.g. `npm i -g @production-master/mcp` (or restore an npm cache) in an earlier CI
>    step, then point the client at the installed binary instead of `npx -y`.
> 2. **Leave the wait unbounded, or set `CLAUDE_CODE_MCP_STARTUP_WAIT_MS` high enough** for a
>    worst-case cold start on your runners (minutes, not 15 seconds) if you must still `npx -y`
>    in the job.
> 3. **Retry or assert registration** before the prompt that needs the tools — `claude mcp list`
>    / the init event's `mcp_server_errors` field (see [Troubleshooting → Connectivity](troubleshooting.md#connectivity)).
>    Fail the job if `production-master` is missing rather than running the prompt anyway.
>
> `CLAUDE_CODE_MCP_STARTUP_WAIT_MS=0` is only for jobs that do **not** need these tools on the
> first (and often only) turn. This is a client-side timing knob — nothing to configure on the
> server. See [Troubleshooting → Connectivity](troubleshooting.md#connectivity) for the full
> explanation.

### Codex

Add to `.codex/config.toml`:

```toml
[mcp_servers.production-master]
command = "npx"
args = ["-y", "@production-master/mcp"]
env = { PM_SESSION_JWT = "<your-token>" }
```

### OpenCode

Add to `opencode.json`:

```jsonc
{
  "mcp": {
    "production-master": {
      "command": ["npx", "-y", "@production-master/mcp"],
      "environment": { "PM_SESSION_JWT": "<your-token>" }
    }
  }
}
```

Reload your client so it picks up the new server.

## Verify the connection


> **Multiplayer Agents (2026-12-07):** when teammates steer this MCP server from Slack/Teams/GitHub shared surfaces, the agent runs as a **team service account** and will not see personal MCP configs or personal skills — register `production-master` as a **team/environment MCP** (and keep tokens in team/env secrets). Enable Team Followups.
>
> **Cursor 3.34.14 / CLI 2026-12-05 tip:** Cursor IDE **3.30+** / **3.31** and CLI **2026-11-17+** match MCP tools by words in each tool's description; **3.31** also surfaces broken `mcp.json` at file+line and fewer empty-arg MCP failures (not only names). Keep descriptions action-oriented so agents can find `investigation.*` tools by intent ([IDE notes](https://cursor.com/docs/release-notes/ide), [CLI changelog](https://cursor.com/docs/cli/changelog)).

Once connected, your client should list the Production Master tools (their schemas come from `@production-master/mcp-tool-contract`). Call one that starts or lists investigations; the server relays it to the hosted service under your bearer token and returns the result. If a call comes back `401`, your token is missing or expired — see [Troubleshooting → Auth](troubleshooting.md#auth-failures).

## Next steps

- [Usage](usage.md) — connecting from each client and the bearer pass-through in depth
- [Commands](reference/commands.md) — the endpoint shape, transports, and config
- [Troubleshooting](troubleshooting.md) — if a connection or auth attempt fails

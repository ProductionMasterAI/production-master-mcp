# Reference — endpoint, transports, and config

`production-master-mcp` is reached over the Model Context Protocol, not a fixed set of slash commands — the callable **tools** are defined by `@production-master/mcp-tool-contract` and discovered at runtime through the standard MCP tool-listing call. This page documents the protocol surface: the endpoint, the two transports, and configuration.

## Endpoint

| Transport | Shape | Use when |
|-----------|-------|----------|
| Streamable HTTP | `POST <server-url>/mcp` | The server runs as a hosted/remote process; the client connects to its URL |
| stdio | client launches the server subprocess (e.g. `npx …`) | The client runs the server locally and talks over standard I/O |

Both transports expose the **same** MCP surface and the same tool set; only the connection mechanism differs. A given client entry configures one transport — a URL for HTTP, a launch command for stdio.

### HTTP request shape

The Streamable HTTP transport follows the MCP standard: MCP JSON-RPC messages are sent as the body of `POST <server-url>/mcp`, and the caller attaches an `Authorization: Bearer <token>` header. That header is forwarded opaquely to the hosted service; the server adds no auth of its own.

## Tools

| Item | Value |
|------|-------|
| Source of truth | `@production-master/mcp-tool-contract` (published on npm) |
| Discovery | standard MCP tool-listing call — your client shows the current set on connect |
| Names & schemas | defined by the contract package; versioned there, not in this repo |

The tool set covers driving Production Master investigations end to end; the exact tool names and their input/output schemas ship with the contract package and are listed by your client once connected.

## Skills

To a client speaking MCP revision **2026-07-28**, the server also serves the hosted service's **skills** through the MCP [Skills extension](https://modelcontextprotocol.io/extensions/skills/overview), on both transports. A client on 2025-11-25 sees exactly the tool-only surface it saw before.

| Item | Value |
|------|-------|
| Source of truth | the hosted service's `GET /v1/mcp/skills`, fetched with **your** bearer each time it is needed; this server ships no skill text |
| Methods | `skills/list`, `skills/get`, and `resources/read` for the files, under `skill://production-master/<skill>/…` |
| Verification | every file's `sha256` and size are re-checked against its bytes before it is served; one mismatch refuses the whole catalog (`upstream_invalid_response`) |
| Caching | per caller (keyed by a hash of the bearer, never shared between callers), for the response's `max-age` (at most 5 minutes), then revalidated with `If-None-Match`, which re-presents your bearer. Hosts are told `ttlMs: 300000`, `cacheScope: private` |
| Failure | an error on `skills/list`, `skills/get` or `resources/read` carrying an `upstream_*` code (see [Troubleshooting](../troubleshooting.md#skills)), never an empty list. Tools keep working |

In Claude Code (v2.1.331+, where MCP skills are in public beta; v2.1.332+ for the `/` menu entry) a skill appears as `<server>:<skill>`, where `<server>` is the name you gave this server in your MCP configuration — for example `production-master:<skill>` if you registered it as `production-master`.

## Resources

To a client speaking MCP revision **2026-07-28**, the server also serves two read-only **resource templates** for investigations, on both transports, under the `investigation://` URI scheme the hosted service uses everywhere. A client on 2025-11-25 sees no `resources` capability, exactly as before.

| URI template | MIME | Content |
|------|------|-------|
| `investigation://{investigationId}` | `application/json` | where the investigation stands — `status`, `phase`, `verdict`, `done`, `awaitingDecision` — plus its first page of event-log lines (`events`, `cursor`, `hasMore`); the same JSON the hosted service's own MCP endpoint serves for this URI |
| `investigation://{investigationId}/report` | `text/markdown` | the investigation's report |

| Item | Value |
|------|-------|
| Source of truth | the hosted service's public run reads (`GET /v1/runs/{id}`, `/events`, `/report`), fetched with **your** bearer on every read; this server stores nothing |
| Token | the hosted service answers these reads for a **personal access token** (over stdio, that is the value of `PM_SESSION_JWT`). A session token is refused upstream (`upstream_unauthorized`) |
| Listing | templates only: `resources/list` names no investigation, so address one by its id |
| Caching | none — hosts are told `ttlMs: 0`, `cacheScope: private`, because a run keeps moving |
| Differences from the hosted endpoint | `consoleUrl` is always `null` (this server does not know where the web console is hosted). Errors carry this server's `upstream_*` codes, as its tool calls do |
| Withheld data | without the `evidence:read` scope the run read carries `eventsWithheld: true` and no events, and a redacted report carries `_meta.evidenceWithheld: true` |
| Failure | a JSON-RPC error, never empty contents (see [Troubleshooting](../troubleshooting.md#resources)) |

## Configuration

The server reads all configuration from the environment at runtime — it ships no baked-in credentials or endpoints.

| Variable | Applies to | Required | Meaning |
|----------|-----------|----------|---------|
| `PM_API_URL` | both transports | yes | Base URL of the Production Master hosted `/v1/*` REST API the server forwards tool calls to. There is no built-in default — the server refuses to start a request without it rather than silently pointing at the wrong host. |
| `PM_SESSION_JWT` | stdio only | yes | Your Production Master session token, fixed for the process's whole run (stdio has no per-request header, unlike HTTP). Missing → the server exits immediately with an error, not a confusing failure on the first tool call. |
| `PM_MCP_HTTP_PORT` | HTTP only | no (default `3000`) | Port the Streamable HTTP transport listens on for `POST /mcp`. Takes precedence over `PORT`. |
| `PORT` | HTTP only | no | Fallback port when `PM_MCP_HTTP_PORT` is unset — the variable container platforms such as Cloud Run set for you. Neither set → `3000`. |

Over HTTP, auth is per-request instead: the caller's `Authorization: Bearer <token>` header is forwarded opaquely to `PM_API_URL` on every call — nothing is read from the environment for it.

Launch: `production-master-mcp` for stdio (default), `production-master-mcp --http` for the Streamable HTTP transport. Over HTTP the server binds all interfaces (`0.0.0.0`) and also answers `GET /health` with `{"status":"ok"}` — no bearer needed, and it never calls the hosted service, so it is safe for container startup and liveness probes.

## Scope

This surface covers connecting to the server, calling its tools, reading the skills the hosted service publishes, and reading investigations and their reports as resources. Anything beyond that — how an investigation reasons, what data it reads — happens on the hosted service and is not controlled from this server.

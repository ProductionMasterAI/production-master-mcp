import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { toNodeHandler } from '@modelcontextprotocol/node';
import {
  createMcpHandler,
  isLegacyRequest,
  McpServer,
  WebStandardStreamableHTTPServerTransport,
} from '@modelcontextprotocol/server';
import { scrubToken } from './tool-router/index.js';
import { registerInvestigationTools, type ToolCallContext } from './register-tools.js';
import { registerSkills } from './register-skills.js';
import { registerInvestigationResources } from './register-resources.js';
import { getHttpPort, HTTP_HOST } from './config.js';
import { PACKAGE_VERSION } from './version.js';

const METHOD_NOT_ALLOWED = {
  jsonrpc: '2.0' as const,
  error: { code: -32000, message: 'Method not allowed: /mcp is a stateless endpoint.' },
  id: null,
};

function bearerFromHeader(header: string | string[] | undefined): string | null {
  const raw = Array.isArray(header) ? header[0] : header;
  if (!raw?.startsWith('Bearer ')) return null;
  const token = raw.slice('Bearer '.length).trim();
  return token || null;
}

const INTERNAL_ERROR_BODY = JSON.stringify({
  jsonrpc: '2.0',
  error: { code: -32603, message: 'Internal server error' },
  id: null,
});

/**
 * One request's server. Skills and the `investigation://` resources are
 * attached only for a 2026-07-28 request: the Skills extension needs that
 * revision, and a 2025-era client's `initialize` must keep declaring exactly
 * what it declared before.
 */
function buildServer(context: ToolCallContext, era: 'legacy' | 'modern'): McpServer {
  const server = new McpServer(
    { name: 'production-master-mcp', version: PACKAGE_VERSION },
    { capabilities: { tools: {} } },
  );
  registerInvestigationTools(server, context);
  if (era === 'modern') {
    registerSkills(server, { bearer: context.bearer });
    registerInvestigationResources(server, { bearer: context.bearer });
  }
  return server;
}

/**
 * Serves one 2025-era (`initialize`-handshake) request: a fresh server and a
 * stateless transport answering with a plain JSON body, exactly as this
 * endpoint answered before the SDK v2 move. Hand-wired rather than the SDK's
 * own stateless fallback because that one always answers over SSE.
 */
async function serveLegacy(request: Request, context: ToolCallContext): Promise<Response> {
  const server = buildServer(context, 'legacy');
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    void transport.close();
    void server.close();
  }
}

/**
 * Handles one `POST /mcp` request. Stateless (AD-23 B3, mirroring the hosted
 * service's own standard-MCP route): a fresh `McpServer` is built per request
 * rather than kept between requests, because every request already carries
 * full identity via its own bearer — there is nothing to keep in a session.
 * The bearer is read directly off this request's `Authorization` header and
 * never touches disk, a log line, or any other request's closure.
 *
 * Both protocol eras share the one tool registration: a 2026-07-28 request
 * (per-request `_meta` envelope, `server/discover`) goes to the SDK's
 * `createMcpHandler`, and a 2025-era request to {@link serveLegacy}. Only the
 * 2026-07-28 path also serves skills, fetched with this request's bearer.
 */
async function handleMcpPost(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const bearer = bearerFromHeader(req.headers.authorization);
  if (!bearer) {
    res.writeHead(401, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'unauthorized' }));
    return;
  }
  const idemHeader = req.headers['idempotency-key'];
  const idempotencyKey = typeof idemHeader === 'string' ? idemHeader : undefined;
  const context: ToolCallContext = { bearer, idempotencyKey };

  // Reported here, where the bearer is in scope, rather than in the caller:
  // this is the only frame that can scrub it out of a message originating in
  // the SDK. Nothing about the request other than its method and path is
  // logged — never the headers, which is where the token lives.
  const report = (error: unknown): void => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`production-master-mcp: POST /mcp failed: ${scrubToken(message, bearer)}`);
  };

  const modern = createMcpHandler(({ era }) => buildServer(context, era), {
    legacy: 'reject',
    onerror: report,
  });
  res.on('close', () => {
    void modern.close();
  });

  const handle = toNodeHandler(
    {
      fetch: async (request) => {
        try {
          return (await isLegacyRequest(request))
            ? await serveLegacy(request, context)
            : await modern.fetch(request);
        } catch (error: unknown) {
          report(error);
          return new Response(INTERNAL_ERROR_BODY, {
            status: 500,
            headers: { 'content-type': 'application/json' },
          });
        }
      },
    },
    { onerror: report },
  );
  try {
    await handle(req, res);
  } catch (error: unknown) {
    // Writing the response can still fail after the handler answered; keep
    // it in this frame so the caller's unscrubbed backstop never sees it.
    report(error);
    if (!res.headersSent) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(INTERNAL_ERROR_BODY);
    }
  }
}

function methodNotAllowed(res: ServerResponse): void {
  res.writeHead(405, { 'content-type': 'application/json' });
  res.end(JSON.stringify(METHOD_NOT_ALLOWED));
}

/**
 * Process liveness for a container orchestrator or load-balancer health
 * check (`GET /health`). It answers only "is this process serving HTTP" and
 * deliberately does NOT call the upstream: a hosted-service blip would
 * otherwise mark every relay replica unhealthy at once and turn a partial
 * upstream failure into a total outage of the endpoint, instead of each tool
 * call reporting its own `upstream_*` failure. Needs no bearer and touches no
 * credential.
 */
function handleHealth(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    methodNotAllowed(res);
    return;
  }
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ status: 'ok' }));
}

function notFound(res: ServerResponse): void {
  res.writeHead(404, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: 'not_found' }));
}

/** Builds the Streamable HTTP server (`POST /mcp`) without starting it — used directly by tests. */
export function createHttpServer(): Server {
  return createServer((req, res) => {
    const path = (req.url ?? '').split('?')[0];
    if (path === '/health') {
      handleHealth(req, res);
      return;
    }
    if (path !== '/mcp') {
      notFound(res);
      return;
    }
    if (req.method === 'POST') {
      handleMcpPost(req, res).catch((error: unknown) => {
        // Only reachable before a bearer has been read (there is no token to
        // leak yet); everything after that point is handled inside
        // `handleMcpPost`, where the bearer is in scope to be scrubbed.
        const message = error instanceof Error ? error.message : String(error);
        console.error(`production-master-mcp: /mcp request rejected: ${message}`);
        if (!res.headersSent) {
          res.writeHead(500, { 'content-type': 'application/json' });
          res.end(INTERNAL_ERROR_BODY);
        }
      });
      return;
    }
    methodNotAllowed(res);
  });
}

/**
 * Starts the Streamable HTTP transport on `0.0.0.0`, port `PM_MCP_HTTP_PORT`,
 * else `PORT`, else 3000 (see `getHttpPort`).
 */
export function startHttpServer(port: number = getHttpPort()): Server {
  const server = createHttpServer();
  server.listen(port, HTTP_HOST, () => {
    console.log(
      `production-master-mcp: Streamable HTTP transport listening on ${HTTP_HOST}:${port}/mcp`,
    );
  });
  return server;
}

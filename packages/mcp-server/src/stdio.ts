import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio, type StdioServerHandle } from '@modelcontextprotocol/server/stdio';
import { registerInvestigationTools } from './register-tools.js';
import { registerSkills } from './register-skills.js';
import { registerInvestigationResources } from './register-resources.js';
import { getStdioSessionBearer } from './config.js';
import { PACKAGE_VERSION } from './version.js';

/**
 * Starts the stdio transport for local MCP hosts (Claude Desktop, Cursor,
 * VS Code, `npx production-master-mcp`). One connection for the process's
 * whole run — the bearer is fixed at startup (`PM_SESSION_JWT`), unlike the
 * HTTP transport where each request carries its own. The SDK's `serveStdio`
 * picks the protocol era from the client's opening message (a 2025-era
 * `initialize` or a 2026-07-28 `server/discover`) and serves both from the
 * same tool registration. Skills and the `investigation://` resources are
 * attached only to a 2026-07-28 connection, so a 2025-era client's
 * `initialize` is unchanged.
 */
export async function startStdioServer(): Promise<StdioServerHandle> {
  const bearer = getStdioSessionBearer();
  return serveStdio(({ era }) => {
    const server = new McpServer(
      { name: 'production-master-mcp', version: PACKAGE_VERSION },
      { capabilities: { tools: {} } },
    );
    registerInvestigationTools(server, { bearer });
    if (era === 'modern') {
      registerSkills(server, { bearer });
      registerInvestigationResources(server, { bearer });
    }
    return server;
  });
}

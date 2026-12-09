import {
  McpServer,
  type CallToolResult,
  type StandardSchemaWithJSON,
} from '@modelcontextprotocol/server';
import {
  INVESTIGATION_MCP_TOOLS,
  investigationMcpToolSchemas,
  wireToolName,
} from '@production-master/mcp-tool-contract';
import { routeInvestigationTool, scrubToken } from './tool-router/index.js';

export interface ToolCallContext {
  /** The caller's own `mcp_session` bearer, forwarded opaquely (AD-23). */
  bearer: string;
  /** Attached to mutating calls as `Idempotency-Key`, when the caller supplied one. */
  idempotencyKey?: string;
}

function toolErrorResult(payload: Record<string, unknown>): CallToolResult {
  return { isError: true, content: [{ type: 'text', text: JSON.stringify(payload) }] };
}

/**
 * Serves `schema` with the JSON Schema dialect SDK v1 advertised: draft-07.
 * SDK v2 asks every schema for draft 2020-12 instead, which would change the
 * `$schema` of all 20 tools in `tools/list`. Only the advertised dialect is
 * pinned — the schema itself, and the validation of every call against it,
 * stay the shared contract's own (`validate` is the contract schema's).
 */
function servedAsDraft07(schema: StandardSchemaWithJSON): StandardSchemaWithJSON {
  const standard = schema['~standard'];
  return {
    '~standard': {
      ...standard,
      jsonSchema: {
        input: (options) => standard.jsonSchema.input({ ...options, target: 'draft-07' }),
        output: (options) => standard.jsonSchema.output({ ...options, target: 'draft-07' }),
      },
    },
  };
}

/**
 * Registers all 20 `investigation.*` tools from the shared contract package
 * onto `server`, each one delegating to {@link routeInvestigationTool}. One
 * definition shared by both transports (HTTP and stdio) — see `http.ts` /
 * `stdio.ts` — so the tool surface can never drift between them.
 */
export function registerInvestigationTools(server: McpServer, context: ToolCallContext): void {
  for (const shortName of INVESTIGATION_MCP_TOOLS) {
    const name = wireToolName(shortName);
    const schema = investigationMcpToolSchemas[shortName];
    const tool = server.registerTool(
      name,
      {
        description:
          `Relay the Production Master hosted investigation API tool "${name}" ` +
          `(short name ${shortName}): start, list, update, or inspect incident ` +
          `investigations and evidence over the public API. Auth is opaque bearer ` +
          `pass-through; this server holds no credentials and never runs model logic.`,
        inputSchema: servedAsDraft07(schema),
      },
      async (args): Promise<CallToolResult> => {
        let result;
        try {
          result = await routeInvestigationTool(
            context.bearer,
            name,
            (args ?? {}) as Record<string, unknown>,
            context.idempotencyKey,
          );
        } catch (error: unknown) {
          // Backstop so nothing escapes as a raw throw. An unhandled throw
          // would be serialised by the SDK as a protocol error carrying an
          // arbitrary message from a layer we do not control — the one shape
          // in which a forwarded token could plausibly ride out. Scrubbed and
          // reported as a distinguishable failure, never as an empty success.
          const message = error instanceof Error ? error.message : String(error);
          return toolErrorResult({
            error: 'relay_error',
            status: 500,
            message: scrubToken(message, context.bearer),
          });
        }
        if (!result.ok) {
          return toolErrorResult({
            error: result.error,
            status: result.status,
            ...(result.message ? { message: result.message } : {}),
            ...(result.fields ? { fields: result.fields } : {}),
          });
        }
        return { content: [{ type: 'text', text: JSON.stringify(result.content) }] };
      },
    );
    // SDK v1 listed every tool with `execution.taskSupport: 'forbidden'` (none
    // of these tools runs as a task); v2 omits it. Set explicitly so 2025-era
    // clients see the same listing. The SDK's 2026-07-28 codec drops this
    // field itself, since that revision removed it from the wire.
    tool.execution = { taskSupport: 'forbidden' };
  }
}

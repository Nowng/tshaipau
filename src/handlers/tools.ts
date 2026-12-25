/**
 * handlers/tools.ts — MCP tool registration for the canvas tools.
 *
 * Error-mapping design (documented for Tasks 4–9):
 *   McpServer.registerTool() SWALLOWS handler exceptions into tool-level
 *   `isError` results — they never surface as JSON-RPC protocol errors. To
 *   honor the plan's requirement that ToolError(4001/4002/4003) and zod
 *   validation failures surface as real JSON-RPC errors, each tool is
 *   registered twice:
 *     1. via server.registerTool() for tool discovery (name/schema/annotations), and
 *     2. via a per-server override of the `tools/call` request handler that
 *        re-runs validation and maps errors to McpError codes:
 *          - unknown tool            → -32601 MethodNotFound
 *          - input validation failure → -32602 InvalidParams
 *          - ToolError(code, msg)     → `code` (4001/4002/4003)
 *          - any other exception      → -32603 InternalError
 *   WARNING — read before registering any further tool (Tasks 4–9): the
 *   override in (b) REPLACES the SDK's own tools/call dispatcher (SDK 1.32.3
 *   installs it exactly once, guarded by _toolHandlersInitialized) and
 *   consults ONLY the WeakMap registry above. Consequence: a tool registered
 *   later via plain server.registerTool() lands in the SDK's _registeredTools
 *   and shows up in tools/list, but is INVISIBLE to the override — every call
 *   to it returns -32601 MethodNotFound (the tool is entirely uncallable;
 *   pinned by tests/canvas.test.ts "plain registerTool() ... uncallable").
 *   Therefore every tool from Task 4 onward MUST be registered exclusively
 *   through registerToolWithJsonRpcErrors(); plain server.registerTool() is
 *   only acceptable for tools that are deliberately never meant to be
 *   callable. (It is NOT merely an error-swallowing concern.)
 */

import {
  ErrorCode,
  McpError,
  type CallToolResult
} from "@modelcontextprotocol/sdk/types.js";
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { McpServer, ToolCallback } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnySchema, SchemaOutput } from "@modelcontextprotocol/sdk/server/zod-compat.js";
import { createCanvas, updateBlock } from "../engine/canvas_manager.js";
import { ToolError } from "../engine/errors.js";
import { createSession, getSession, isExpired, touchSession } from "../engine/session.js";
import { canvasCreateInput, updateBlockInput } from "../schema/bm_schemas.js";

/** Minimal deps seam so tests could inject a different session store. */
export interface CanvasToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

type ToolRegistryEntry = {
  schema: AnySchema;
  // Args type is re-established at the call site from request.params.arguments.
  handler: (args: any) => CallToolResult;
};

const registries = new WeakMap<McpServer, Map<string, ToolRegistryEntry>>();
const overrideInstalled = new WeakSet<McpServer>();

function registryFor(server: McpServer): Map<string, ToolRegistryEntry> {
  let reg = registries.get(server);
  if (!reg) {
    reg = new Map();
    registries.set(server, reg);
  }
  return reg;
}

function toolResult(structured: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(structured) }],
    structuredContent: structured
  };
}

/**
 * Register a tool so that (a) it is discoverable with its zod schema, and
 * (b) calls to it are served by the JSON-RPC error-mapping override instead
 * of registerTool's error-swallowing wrapper.
 */
export function registerToolWithJsonRpcErrors<Args extends AnySchema>(
  server: McpServer,
  name: string,
  description: string,
  schema: Args,
  handler: (args: SchemaOutput<Args>) => CallToolResult
): void {
  // (a) discovery registration. The wrapped handler mirrors the override's
  // logic for the (unreachable in practice) case where a client calls through
  // the base registration path. The cast is needed because ToolCallback's
  // conditional type cannot be verified for a generic Args.
  server.registerTool(
    name,
    { description, inputSchema: schema },
    ((args: SchemaOutput<Args>) => {
      try {
        return handler(args);
      } catch (err) {
        if (err instanceof ToolError) {
          throw new McpError(err.code, err.message);
        }
        throw err;
      }
    }) as unknown as ToolCallback<Args>
  );

  registryFor(server).set(name, { schema, handler: handler as (args: any) => CallToolResult });

  // (b) install the tools/call override exactly once per server.
  if (!overrideInstalled.has(server)) {
    overrideInstalled.add(server);
    const lowLevel = server.server;
    lowLevel.setRequestHandler(CallToolRequestSchema, (request, _extra) => {
      const reg = registryFor(server);
      const entry = reg.get(request.params.name);
      if (!entry) {
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
      }
      let args: Record<string, unknown>;
      try {
        // AnySchema is a zod3/zod4 union; both expose .parse at runtime.
        const parseable = entry.schema as unknown as { parse: (value: unknown) => unknown };
        args = parseable.parse(request.params.arguments ?? {}) as Record<string, unknown>;
      } catch (err) {
        throw new McpError(ErrorCode.InvalidParams, `Input validation error: ${String(err)}`);
      }
      try {
        return entry.handler(args);
      } catch (err) {
        if (err instanceof ToolError) {
          throw new McpError(err.code, err.message);
        }
        throw err;
      }
    });
  }
}

/**
 * Register the two canvas tools (Task 3 of the BM orchestrator plan) on the
 * given server, wired to the real in-memory session store.
 */
export function registerCanvasTools(server: McpServer, deps: CanvasToolDeps = { getSession, touchSession }): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_create",
    "建立一個新的商業模式圖板會話（9 個空白區塊，可選填入初始價值主張）。回傳 session_handle 與 canvas_id。",
    canvasCreateInput,
    (input) => {
      const handle = createSession();
      const session = deps.getSession(handle);
      if (!session) {
        // Unreachable with the real in-memory store; defensive.
        throw new ToolError(4003, "Session_Expired: new session could not be resolved");
      }
      const canvas = createCanvas(session, input);
      session.canvas = canvas;
      deps.touchSession(handle);
      return toolResult({
        session_handle: handle,
        canvas_id: canvas.canvas_id,
        status: "CREATED",
        message: "已成功建立商業模式圖板會話。"
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_update_block",
    "更新指定區塊的項目（ADD / REPLACE_ALL / REMOVE）。任何破壞框架庫 §一.2 三條完整性規則的變更會被拒絕（4001）且不修改圖板。",
    updateBlockInput,
    (input) => {
      const session = deps.getSession(input.session_handle);
      if (!session || isExpired(session) || session.canvas === null) {
        // Expired or never-canvas session: 4003 per plan error table.
        throw new ToolError(4003, "Session_Expired: session not found or expired");
      }
      const items = updateBlock(session.canvas, input.block_name, input.action, input.items);
      deps.touchSession(input.session_handle);
      return toolResult({
        session_handle: input.session_handle,
        canvas_id: session.canvas.canvas_id,
        block_name: input.block_name,
        action: input.action,
        status: "UPDATED",
        items
      });
    }
  );
}
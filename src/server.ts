import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerCanvasTools } from "./handlers/tools.js";

/**
 * Creates the bm-orchestrator MCP server.
 *
 * Later tasks register handlers (patterns, simulation, etc.)
 * on the returned instance. Canvas tools (Task 3) are registered here.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "bm-orchestrator-server",
    version: "1.0.0"
  });
  registerCanvasTools(server);
  return server;
}
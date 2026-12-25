import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

/**
 * Creates the bm-orchestrator MCP server.
 *
 * Later tasks register handlers (canvas, patterns, simulation, etc.)
 * on the returned instance.
 */
export function createServer(): McpServer {
  return new McpServer({
    name: "bm-orchestrator-server",
    version: "1.0.0"
  });
}
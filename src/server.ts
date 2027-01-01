import { randomUUID } from "node:crypto";
import {
  createServer as createHttpServer,
  type IncomingMessage,
  type ServerResponse
} from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  ErrorCode,
  ListResourcesRequestSchema,
  McpError,
  ReadResourceRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import {
  registerCanvasTools,
  registerPatternTools,
  registerRecombinationTools,
  registerSimulatorTools,
  registerSimulationTools,
  registerHypothesisTools,
  registerCanvasRenderTools,
  registerVpcTools,
  registerReportTools,
  registerCompositeStressTools,
  registerMultiRevenueTools,
  registerPitchDeckTools
} from "./handlers/tools.js";
import { registerPrompts } from "./handlers/prompts.js";
import { getSession, listSessions, sweepExpiredSessions } from "./engine/session.js";
import {
  listCanvasResources,
  readResourceUri,
  ResourceNotFoundError
} from "./handlers/resources.js";

/**
 * Creates the tshaipau MCP server.
 *
 * Task 9 wires every tool group and the prompt set:
 *   - registerCanvasTools        → bm_canvas_create, bm_canvas_update_block
 *   - registerPatternTools       → bm_pattern_search, bm_pattern_neighbors
 *   - registerRecombinationTools → bm_pattern_recombine, bm_decoupling_analysis,
 *                                  bm_epicenter_ideation
 *   - registerSimulatorTools     → bm_scenario_stress_test, bm_financial_simulator
 *   - registerSimulationTools    → bm_simulation_run, bm_sensitivity_analysis,
 *                                  bm_cash_percentiles (v1.8 T5),
 *                                  bm_simulation_feedback_loop
 *   - registerHypothesisTools    → bm_hypothesis_matrix, bm_storyboard_narrative
 *   - registerCanvasRenderTools  → bm_canvas_render (v1.1 Task 3)
 *   - registerVpcTools           → bm_vpc_update_block, bm_vpc_render (v1.8 T3/T4)
 *   - registerReportTools        → bm_report_generate, bm_report_finalize
 *   - registerCompositeStressTools → bm_composite_stress_test (v1.2 Task 4)
 *   - registerMultiRevenueTools  → bm_multi_revenue_simulation (v1.2 Task 5)
 *   - registerPitchDeckTools     → bm_pitch_deck_generate (v1.2 Task 6)
 *   - registerPrompts            → bm_workshop_facilitator, bm_disruption_audit,
 *                                  bm_pivot_strategy, bm_pattern_browse
 * Total: 25 tools + 4 prompts.
 *
 * v1.2 Task 3 adds native MCP resources (not counted as tools): per live
 * session, canvas svg/json snapshots and — only when one exists — the latest
 * report html. The dynamic filtering requirement rules out registerResource
 * (its templates are listed statically), so the low-level request handlers
 * are wired directly on the underlying Server.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "tshaipau",
    version: "2.1.0"
  });
  registerCanvasTools(server);
  registerPatternTools(server);
  registerRecombinationTools(server);
  registerSimulatorTools(server);
  registerSimulationTools(server);
  registerHypothesisTools(server);
  registerCanvasRenderTools(server);
  registerVpcTools(server);
  registerReportTools(server);
  registerCompositeStressTools(server);
  registerMultiRevenueTools(server);
  registerPitchDeckTools(server);
  registerPrompts(server);

  // v1.2 Task 3: native MCP resources. Declare the capability so clients see
  // it in the initialize handshake; no list-changed notifications are sent.
  server.server.registerCapabilities({ resources: { listChanged: false } });
  server.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: listCanvasResources(listSessions())
  }));
  server.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    try {
      const { mimeType, text } = readResourceUri(request.params.uri, getSession);
      return { contents: [{ uri: request.params.uri, mimeType, text }] };
    } catch (err) {
      if (err instanceof ResourceNotFoundError) {
        // MCP standard error path; the SDK itself uses InvalidParams for
        // "resource not found", so no new error code is introduced.
        throw new McpError(ErrorCode.InvalidParams, err.message);
      }
      throw err;
    }
  });

  return server;
}

/** Result handle returned by {@link startHttpServer}. */
export interface HttpServerHandle {
  /** Base URL actually listened on (ephemeral port resolved when port=0). */
  url: string;
  /** Actual TCP port listened on. */
  port: number;
  /** Stop accepting and close all open connections. */
  close: () => Promise<void>;
}

/**
 * v1.6 Task A: Streamable HTTP transport (design §A「transport 雙模式」).
 *
 * Stateful mode: one StreamableHTTPServerTransport + one McpServer instance
 * per transport session, keyed by the `Mcp-Session-Id` header. The business
 * session store (src/engine/session.ts) stays global by design decision —
 * HTTP transport sessions and business sessions are distinct concepts.
 *
 * `enableJsonResponse: true` — POST responses are plain JSON; this server is
 * a request/response tool server and needs no server-initiated SSE streams.
 *
 * Legacy SSE transport is deliberately NOT implemented (deferred ×3 per
 * review history on bm-req-transport); see the spec's review entries.
 */
export async function startHttpServer(
  opts: { host?: string; port?: number } = {}
): Promise<HttpServerHandle> {
  const host = opts.host ?? "127.0.0.1";
  const port = opts.port ?? 3000;
  const transports = new Map<string, StreamableHTTPServerTransport>();

  const httpServer = createHttpServer((req, res) => {
    void routeRequest(req, res).catch((err: unknown) => {
      console.error("[tshaipau] http request failed:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("content-type", "application/json");
        res.end(
          JSON.stringify({
            jsonrpc: "2.0",
            error: { code: -32603, message: "Internal error" },
            id: null
          })
        );
      }
    });
  });

  async function routeRequest(
    req: IncomingMessage,
    res: ServerResponse
  ): Promise<void> {
    const sessionId = req.headers["mcp-session-id"];

    if (typeof sessionId === "string" && sessionId.length > 0) {
      const transport = transports.get(sessionId);
      if (!transport) {
        res.statusCode = 404;
        res.setHeader("content-type", "application/json");
        res.end(
          JSON.stringify({
            jsonrpc: "2.0",
            error: { code: -32001, message: "Session not found" },
            id: null
          })
        );
        return;
      }
      await transport.handleRequest(req, res);
      return;
    }

    if (req.method !== "POST") {
      // GET/DELETE without a session header: nothing to route to.
      res.statusCode = 400;
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Bad Request: missing Mcp-Session-Id" },
          id: null
        })
      );
      return;
    }

    // POST without a session header: initialize candidate. The SDK rejects
    // non-initialize requests (400) and leaves sessionId unset, so the
    // throwaway server/transport pair is simply garbage-collected.
    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      enableJsonResponse: true,
      onsessionclosed: (sid: string) => {
        transports.delete(sid);
      }
    });
    await server.connect(transport);
    await transport.handleRequest(req, res);
    if (transport.sessionId) {
      transports.set(transport.sessionId, transport);
    }
  }

  await new Promise<void>((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(port, host, () => resolve());
  });

  // v2.1 R1 (bm-req-session-ttl-sweep): hourly sweep of expired business
  // sessions in HTTP mode. unref'd — the timer never holds the process (or
  // vitest exit) open; cleared in close() below.
  const sweepTimer = setInterval(() => sweepExpiredSessions(), 60 * 60 * 1000);
  sweepTimer.unref();

  const address = httpServer.address();
  const actualPort =
    typeof address === "object" && address !== null ? address.port : port;
  const hostForUrl = host.includes(":") ? `[${host}]` : host;

  return {
    url: `http://${hostForUrl}:${actualPort}`,
    port: actualPort,
    close: async () => {
      clearInterval(sweepTimer);
      httpServer.closeAllConnections();
      await new Promise<void>((resolve) => {
        httpServer.close(() => resolve());
      });
    }
  };
}

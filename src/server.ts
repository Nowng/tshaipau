import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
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
  registerReportTools,
  registerCompositeStressTools,
  registerMultiRevenueTools,
  registerPitchDeckTools
} from "./handlers/tools.js";
import { registerPrompts } from "./handlers/prompts.js";
import { getSession, listSessions } from "./engine/session.js";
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
 *                                  bm_simulation_feedback_loop
 *   - registerHypothesisTools    → bm_hypothesis_matrix, bm_storyboard_narrative
 *   - registerCanvasRenderTools  → bm_canvas_render (v1.1 Task 3)
 *   - registerReportTools        → bm_report_generate, bm_report_finalize
 *   - registerCompositeStressTools → bm_composite_stress_test (v1.2 Task 4)
 *                                  (v1.1 Task 4)
 *   - registerMultiRevenueTools  → bm_multi_revenue_simulation (v1.2 Task 5)
 *   - registerPitchDeckTools     → bm_pitch_deck_generate (v1.2 Task 6)
 *   - registerPrompts            → bm_workshop_facilitator, bm_disruption_audit,
 *                                  bm_pivot_strategy, bm_pattern_browse
 * Total: 22 tools + 4 prompts.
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
    version: "1.2.0"
  });
  registerCanvasTools(server);
  registerPatternTools(server);
  registerRecombinationTools(server);
  registerSimulatorTools(server);
  registerSimulationTools(server);
  registerHypothesisTools(server);
  registerCanvasRenderTools(server);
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

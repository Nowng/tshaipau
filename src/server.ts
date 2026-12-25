import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  registerCanvasTools,
  registerPatternTools,
  registerRecombinationTools,
  registerSimulatorTools,
  registerSimulationTools,
  registerHypothesisTools,
  registerCanvasRenderTools,
  registerReportTools
} from "./handlers/tools.js";
import { registerPrompts } from "./handlers/prompts.js";

/**
 * Creates the bm-orchestrator MCP server.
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
 *                                  (v1.1 Task 4)
 *   - registerPrompts            → bm_workshop_facilitator, bm_disruption_audit,
 *                                  bm_pivot_strategy, bm_pattern_browse
 * Total: 17 tools + 4 prompts.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "bm-orchestrator-server",
    version: "1.1.0"
  });
  registerCanvasTools(server);
  registerPatternTools(server);
  registerRecombinationTools(server);
  registerSimulatorTools(server);
  registerSimulationTools(server);
  registerHypothesisTools(server);
  registerCanvasRenderTools(server);
  registerReportTools(server);
  registerPrompts(server);
  return server;
}

/**
 * handlers/tools.ts — MCP tool registration (canvas tools + pattern tools so far;
 * Tasks 5–9 append the remaining register*Tools functions here).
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
import { hypothesisMatrix, storyboard } from "../engine/hypothesis.js";
import { searchPatterns } from "../engine/pattern_db.js";
import {
  decouplingAnalysis,
  epicenterIdeation,
  recombine,
  resolveBasePatterns
} from "../engine/recombination.js";
import {
  createSession,
  getSession,
  isExpired,
  touchSession,
  type Canvas
} from "../engine/session.js";
import { financialSimulator } from "../engine/simulator.js";
import { stressTest } from "../engine/stress.js";
import {
  feedbackLoop,
  runSimulation,
  sensitivityAnalysis
} from "../engine/monte_carlo.js";
import {
  canvasCreateInput,
  decouplingAnalysisInput,
  epicenterIdeationInput,
  feedbackLoopInput,
  financialSimulatorInput,
  hypothesisMatrixInput,
  patternRecombineInput,
  patternSearchInput,
  scenarioStressTestInput,
  sensitivityInput,
  simulationRunInput,
  storyboardNarrativeInput,
  updateBlockInput
} from "../schema/bm_schemas.js";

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

/**
 * Register the pattern-KB tool (Task 4 of the BM orchestrator plan).
 *
 * bm_pattern_search is stateless (Spec 工具 3: no session_handle). An empty
 * result set surfaces as ToolError(4002, "Pattern_NotFound") from the engine
 * and is mapped to JSON-RPC 4002 by the shared override — per Review Focus #3
 * a miss is an error, never an empty pattern list.
 */
export function registerPatternTools(server: McpServer): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_pattern_search",
    "檢索與比對經典商業模式知識庫（21 個模式）。支援關鍵字 query（比對模式名稱/核心邏輯/引導提示詞）、類別 category（Revenue/Platform/Operation/Strategy/ALL）與顧客價值鏈脫鉤階段 decoupling_stage 過濾；無符合結果時回傳 JSON-RPC 錯誤 4002 Pattern_NotFound。",
    patternSearchInput,
    (input) => {
      const patterns = searchPatterns(input);
      return toolResult({
        status: "SUCCESS",
        count: patterns.length,
        query: input.query ?? null,
        category: input.category ?? null,
        decoupling_stage: input.decoupling_stage ?? null,
        patterns
      });
    }
  );
}

/**
 * Register the recombination trio (Task 5 of the BM orchestrator plan):
 * bm_pattern_recombine, bm_decoupling_analysis, bm_epicenter_ideation.
 *
 * All three require a live session handle; unknown or expired handles
 * surface ToolError(4003, "Session_Not_Found") via the shared override.
 * Like registerPatternTools, this function is NOT wired into src/server.ts —
 * Task 9 owns server wiring per the plan.
 */
export interface RecombinationToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

export function registerRecombinationTools(
  server: McpServer,
  deps: RecombinationToolDeps = { getSession, touchSession }
): void {
  function requireSession(handle: string) {
    const session = deps.getSession(handle);
    if (!session || isExpired(session)) {
      throw new ToolError(4003, "Session_Not_Found");
    }
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_pattern_recombine",
    "以 Gassmann 90% 重組法則強制融合 2-3 個知識庫商業模式（base_pattern_ids 為模式名稱），產生新的組合模型與交叉假說；可傳 innovation_goal 讓假說聚焦創新目標。未知模式 id 或數量不在 [2,3] 回傳 4002。",
    patternRecombineInput,
    (input) => {
      requireSession(input.session_handle);
      const basePatterns = resolveBasePatterns(input.base_pattern_ids);
      const result = recombine(basePatterns, input.innovation_goal);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        ...result
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_decoupling_analysis",
    "輸入顧客價值鏈（CVC）各階段步驟，聚合各階段總成本、為每個步驟給出知識庫模式衍生的減法建議（friction_points），並標出成本總和最高的破口階段（biggest_gap，同分取 CVC 順序較前者）。步驟不可為空，否則回傳 4002。",
    decouplingAnalysisInput,
    (input) => {
      requireSession(input.session_handle);
      const result = decouplingAnalysis(input.industry_cvc_steps);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        ...result
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_epicenter_ideation",
    "以創新震央（Resource-driven / Offer-driven / Customer-driven / Finance-driven / Multiple-epicenter-driven）發想：產生對應.canvas 區塊的發想方向（含知識庫模式引用 pattern_refs）與全部 9 個區塊的 canvas_hints；可傳 constraints 約束條件。",
    epicenterIdeationInput,
    (input) => {
      requireSession(input.session_handle);
      const result = epicenterIdeation(input.epicenter, input.constraints);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        epicenter: input.epicenter,
        constraints: input.constraints ?? null,
        ...result
      });
    }
  );
}

export interface SimulatorToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the two simulation tools (Task 6 of the BM orchestrator plan):
 * bm_scenario_stress_test (What-if scenario injection) and bm_financial_simulator
 * (unit economics). NOT wired into src/server.ts here — Task 9 owns wiring.
 */
export function registerSimulatorTools(
  server: McpServer,
  deps: SimulatorToolDeps = { getSession, touchSession }
): void {
  function requireSession(handle: string) {
    const session = deps.getSession(handle);
    if (!session || isExpired(session)) {
      throw new ToolError(4003, "Session_Not_Found");
    }
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_scenario_stress_test",
    "注入外部极端情境（COMPETITOR_PRICE_WAR / SUPPLY_CHAIN_SHOCK / CUSTOMER_CHURN_SPIKE / REGULATORY_RESTRICTION / FREE_SUBSTITUTE_LAUNCH / DECOUPLING_BREACH）执行 What-if 压力测试：回传情境名称、依严重度（1–5，预设 3）缩放的区块 shocks 与生存建议。未知 session 回传 4003。",
    scenarioStressTestInput,
    (input) => {
      requireSession(input.session_handle);
      const severity = input.severity ?? 3;
      const result = stressTest(input.scenario_type, severity);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        scenario_type: input.scenario_type,
        severity,
        ...result
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_financial_simulator",
    "单位经济与财务模拟（财务机制 §二）：LTV = ARPU × GrossMargin% / churn（无毛利率输入时假设 1.0）、LTV/CAC 与 CAC 回本期；基准 LTV/CAC ≥ 3.0 健康、< 1.0 不健康、回本 < 12 个月方可 HEALTHY。缺 arpu/cac/churn 回传 INSUFFICIENT_DATA。未知 session 回传 4003。",
    financialSimulatorInput,
    (input) => {
      requireSession(input.session_handle);
      const result = financialSimulator({
        pricing_model: input.pricing_model,
        estimated_cac: input.estimated_cac,
        estimated_arpu: input.estimated_arpu,
        monthly_churn_rate: input.monthly_churn_rate,
        fixed_costs_monthly: input.fixed_costs_monthly
      });
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        pricing_model: input.pricing_model,
        ...result
      });
    }
  );
}

/** Minimal deps seam for the simulation trio (only the feedback-loop tool
 *  touches session state; the other two are stateless per their schemas). */
export interface SimulationToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the simulation trio (Task 7 of the BM orchestrator plan, Skill 4):
 * bm_simulation_run, bm_sensitivity_analysis, bm_simulation_feedback_loop.
 *
 * Per the plan, wiring into src/server.ts is owned by Task 9 — this function
 * is deliberately NOT called from the server entrypoint yet.
 */
export function registerSimulationTools(
  server: McpServer,
  deps: SimulationToolDeps = { getSession, touchSession }
): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_simulation_run",
    "36 个月滚动财务模拟（Skill 4 第一步）：以 cac/arpu/churn/opex/starting_cash 推算逐月获客（active/12 假设）、流失、MRR 与现金余额（自 starting_cash 滚动），并输出复用单位经济规则（LTV/CAC ≥ 3.0、CAC 回本 < 12 个月）的基准判定与首个转负月份。arpu/cac ≤ 0 等无效输入回传 -32602。本工具无状态，不需 session。",
    simulationRunInput,
    (input) => {
      const result = runSimulation(input);
      return toolResult({ status: "SUCCESS", ...result });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_sensitivity_analysis",
    "蒙特卡洛敏感性分析（Skill 4 第二步）：在给定 cac/churn 区间内均匀采样（mulberry32 种子随机数，预设 1000 次试验），回传破产风险百分比（任一月现金 < 0）、逐月现金 P10/P50/P90 百分位，以及标示现金流最危险变量的 tornado 影响幅度。无效区间回传 -32602。本工具无状态，不需 session。",
    sensitivityInput,
    (input) => {
      const result = sensitivityAnalysis(input);
      return toolResult({ status: "SUCCESS", ...result });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_simulation_feedback_loop",
    "模拟反馈回路诊断（Skill 4 第三步）：诊断 A（CAC 回本 ≥ 12 个月）→【通路 CHANNELS】转向 PLG 产品驱动增长；诊断 B（月流失率 > 8%）→【顾客关系 CUSTOMER_RELATIONSHIPS】导入 Lock-in 锁入机制；诊断 C（runway < 6 个月）→【关键活动 KEY_ACTIVITIES】外包调降固定成本或【收益流 REVENUE_STREAMS】加入前置开办费；健康时回传空诊断数组。未知 session 回传 4003。",
    feedbackLoopInput,
    (input) => {
      const session = deps.getSession(input.session_handle);
      if (!session || isExpired(session)) {
        throw new ToolError(4003, "Session_Not_Found");
      }
      const result = feedbackLoop(input.results);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        ...result
      });
    }
  );
}

/** Minimal deps seam for the hypothesis pair (both read canvas state). */
export interface HypothesisToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the hypothesis pair (Task 8 of the BM orchestrator plan, Skill 5):
 * bm_hypothesis_matrix, bm_storyboard_narrative.
 *
 * Both tools read the session's canvas, so they are session-gated like the
 * Task 5/6/7 tools: unknown/expired session — or a session that has no canvas
 * yet — raises 4003 "Session_Not_Found".
 *
 * Per the plan, wiring into src/server.ts is owned by Task 9 — this function
 * is deliberately NOT called from the server entrypoint yet.
 */
export function registerHypothesisTools(
  server: McpServer,
  deps: HypothesisToolDeps = { getSession, touchSession }
): void {
  function requireCanvas(handle: string): Canvas {
    const session = deps.getSession(handle);
    if (!session || isExpired(session)) {
      throw new ToolError(4003, "Session_Not_Found");
    }
    if (session.canvas === null) {
      throw new ToolError(4003, "Session_Not_Found");
    }
    return session.canvas;
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_hypothesis_matrix",
    "假說矩陣（Skill 5 第一步）：從圖板空白/過薄區塊推導最危險假設與 MVP 驗證實驗——價值主張空白 → Landing Page 預售測試點擊率（Desirability）；收益流支撐不足 → A/B 定價測試驗證 ARPU（Viability）；關鍵活動/關鍵伙伴/關鍵資源過薄 → 可行性實驗（Feasibility）。任何圖板（含全空白或全填滿）皆回傳 ≥ 3 條假設與對應實驗。未知 session 或 session 尚無圖板回傳 4003。",
    hypothesisMatrixInput,
    (input) => {
      const canvas = requireCanvas(input.session_handle);
      const result = hypothesisMatrix(canvas);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        ...result
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_storyboard_narrative",
    "故事線腳本（Skill 5 第二步）：以 Customer_Journey（顧客旅程）/ Investor_Pitch（投資人簡報）/ Internal_Alignment（內部對齊）三種視角，將已填寫區塊按視角順序編排為敘事節點 beats 與 narrative 文本；尚未填寫的圖板會在敘文中註記缺口（beats 為空）。未知 perspective 回傳 -32602；未知 session 或 session 尚無圖板回傳 4003。",
    storyboardNarrativeInput,
    (input) => {
      const canvas = requireCanvas(input.session_handle);
      const result = storyboard(canvas, input.perspective);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle: input.session_handle,
        perspective: input.perspective,
        ...result
      });
    }
  );
}
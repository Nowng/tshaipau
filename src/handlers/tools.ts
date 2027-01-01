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

import { randomBytes } from "node:crypto";
import {
  ErrorCode,
  McpError,
  type CallToolResult
} from "@modelcontextprotocol/sdk/types.js";
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { McpServer, ToolCallback } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AnySchema, SchemaOutput } from "@modelcontextprotocol/sdk/server/zod-compat.js";
import {
  applyBatchDiff,
  applyVpcBatchDiff,
  createCanvas,
  createVpcCanvas,
  updateBlock,
  updateVpcBlock
} from "../engine/canvas_manager.js";
import { renderCanvasSvg } from "../engine/canvas_svg.js";
import { renderVpcSvg } from "../engine/vpc_svg.js";
import { ToolError } from "../engine/errors.js";
import { hypothesisMatrix, storyboard } from "../engine/hypothesis.js";
import { getPatternNeighbors, lookupGassmann55, searchPatterns } from "../engine/pattern_db.js";
import {
  decouplingAnalysis,
  epicenterIdeation,
  recombineWithEdges,
  resolveBasePatternRefs
} from "../engine/recombination.js";
import { finalizeReport, generateReportHtml } from "../engine/report_html.js";
import {
  createSession,
  getSession,
  getSnapshot,
  isExpired,
  setSnapshot,
  touchSession,
  type Canvas,
  type SessionState,
  type SnapshotState,
  type VpcCanvas
} from "../engine/session.js";
import { financialSimulator } from "../engine/simulator.js";
import { stressTest } from "../engine/stress.js";
import {
  compositeStress,
  stressedFinancialParams,
  type CompositeFinancialBaseline
} from "../engine/composite_stress.js";
import {
  cashPercentiles,
  feedbackLoop,
  runSimulation,
  sensitivityAnalysis
} from "../engine/monte_carlo.js";
import { multiRevenueSimulation } from "../engine/revenue_streams.js";
import { generatePitchDeck } from "../engine/pitch_deck.js";
import {
  BLOCK_KEYS,
  VPC_BLOCK_KEYS,
  canvasCreateInput,
  canvasRenderInput,
  canvasRollbackInput,
  canvasSnapshotInput,
  cashPercentilesInput,
  compositeStressInput,
  decouplingAnalysisInput,
  epicenterIdeationInput,
  feedbackLoopInput,
  financialSimulatorInput,
  hypothesisMatrixInput,
  multiRevenueInput,
  patternNeighborsInput,
  patternRecombineInput,
  patternSearchInput,
  pitchDeckInput,
  reportGenerateInput,
  reportFinalizeInput,
  scenarioStressTestInput,
  sensitivityInput,
  simulationRunInput,
  storyboardNarrativeInput,
  updateBlockInput,
  vpcUpdateBlockInput,
  type BLOCK_KEY,
  type VPC_BLOCK_KEY
} from "../schema/bm_schemas.js";

/**
 * Shared session gate (v1.6.1, bm-req-error-message-semantics): the error
 * code stays 4003 (v1.1 policy — no new codes), but the message is split by
 * cause so callers can branch on it:
 *   handle not in store  → Session_Not_Found
 *   TTL expired (> 24h)  → Session_Expired
 *   canvas === null      → Session_No_Canvas — only checked when
 *                          requireCanvas is true; tools that legitimately
 *                          work without a canvas (e.g. bm_composite_stress_test)
 *                          pass requireCanvas=false.
 */
function requireActiveSession(
  getSession: (handle: string) => SessionState | null,
  handle: string,
  requireCanvas = false
): SessionState {
  const session = getSession(handle);
  if (session === null) {
    throw new ToolError(4003, "Session_Not_Found");
  }
  if (isExpired(session)) {
    throw new ToolError(4003, "Session_Expired");
  }
  if (requireCanvas && session.canvas === null) {
    throw new ToolError(4003, "Session_No_Canvas");
  }
  return session;
}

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
 * Register the canvas tools (Task 3 of the BM orchestrator plan) on the
 * given server, wired to the real in-memory session store. v1.2 Task 2
 * extends the group with bm_canvas_snapshot / bm_canvas_rollback.
 */
export function registerCanvasTools(server: McpServer, deps: CanvasToolDeps = { getSession, touchSession }): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_create",
    "建立一個新的商業模式圖板會話（9 個空白區塊，可選填入初始價值主張）。回傳 session_handle 與 canvas_id；提供 initial_value_proposition 時另回 notes，說明未連結 seed 在 strict Rule 1 下的 4001 Trap（須先 REMOVE 或以 REPLACE_ALL 處理）。",
    canvasCreateInput,
    (input) => {
      const handle = createSession();
      const session = deps.getSession(handle);
      if (!session) {
        // Unreachable with the real in-memory store; defensive.
        // v1.7 (bm-req-error-message-semantics 三分流對齊): session 不存在 →
        // Session_Not_Found（非 TTL 過期，故不用 Session_Expired）。
        throw new ToolError(4003, "Session_Not_Found");
      }
      const canvas = createCanvas(session, input);
      session.canvas = canvas;
      deps.touchSession(handle);
      const result: Record<string, unknown> = {
        session_handle: handle,
        canvas_id: canvas.canvas_id,
        status: "CREATED",
        message: "已成功建立商業模式圖板會話。"
      };
      // v1.8 (bm-req-tool-canvas-create 修訂 O1): seeded VP carries no links;
      // strict Rule 1 makes every later mutation fail 4001 until dealt with —
      // surface the trap in notes (only when a seed was provided; the Strict
      // response shape is otherwise unchanged).
      if (input.initial_value_proposition !== undefined) {
        result.notes = [
          "initial_value_proposition 建立的 VALUE_PROPOSITION 無 link_to_block_id；strict Rule 1 下任何後續 bm_canvas_update_block 將回 4001 Canvas_Logic_Conflict，直到以 REMOVE 移除該 seed 或以 REPLACE_ALL 換入具連結的 VP。"
        ];
      }
      return toolResult(result);
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_update_block",
    "更新圖板區塊。二選一寫回模式：單筆模式提供 block_name/action/items（ADD / REPLACE_ALL / REMOVE）；批次模式提供 diffs（1–5 筆，每筆 {block_name, action, items}）一次寫入多個區塊。批次模式 diffs 依序逐筆套用；每筆 diff 對前一 diff 套用後的全圖板狀態執行完整審計；任一 diff 失敗則整批回滾至批次前狀態並回 4001。批次模式具原子性：任一筆失敗（含完整性規則 4001）時整個圖板還原為批次前狀態。任何破壞框架庫 §一.2 三條完整性規則的變更會被拒絕（4001）且不修改圖板。",
    updateBlockInput,
    (input) => {
      const session = requireActiveSession(deps.getSession, input.session_handle, true);
      // The shared gate (requireCanvas=true) already threw Session_No_Canvas;
      // this re-check only narrows the type for the canvas writes below
      // (same defensive pattern as bm_canvas_create).
      const canvas = session.canvas;
      if (canvas === null) {
        throw new ToolError(4003, "Session_No_Canvas");
      }
      if (input.diffs !== undefined) {
        // Batch write-back mode (v1.1 Task 1): atomic across all diffs.
        const blocks = applyBatchDiff(canvas, input.diffs);
        deps.touchSession(input.session_handle);
        return toolResult({
          session_handle: input.session_handle,
          canvas_id: canvas.canvas_id,
          status: "UPDATED",
          blocks
        });
      }
      // Legacy single-block mode — updateBlockInput's schema guarantees all
      // three fields when `diffs` is absent (mutual exclusion enforced there).
      const items = updateBlock(canvas, input.block_name!, input.action!, input.items!);
      deps.touchSession(input.session_handle);
      return toolResult({
        session_handle: input.session_handle,
        canvas_id: canvas.canvas_id,
        block_name: input.block_name,
        action: input.action,
        status: "UPDATED",
        items
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_snapshot",
    "為目前圖板建立命名快照（v1.2）：深拷貝目前 9 個區塊內容存入 session，相同 label 再次快照會覆寫舊快照（最新內容蓋過舊的）。輸出 { snapshot_id, snapshot_label, created_at, block_item_counts, status: 'SNAPSHOT_CREATED' }，snapshot_id 形如 snap_＋8 位十六進位。未知 session 或 session 尚無圖板回傳 4003。",
    canvasSnapshotInput,
    (input) => {
      const session = requireActiveSession(deps.getSession, input.session_handle, true);
      // The shared gate (requireCanvas=true) already threw Session_No_Canvas;
      // this re-check only narrows the type for the canvas reads below
      // (same defensive pattern as bm_canvas_create).
      const canvas = session.canvas;
      if (canvas === null) {
        throw new ToolError(4003, "Session_No_Canvas");
      }
      // Deep copy so later canvas mutations never alias the snapshot.
      // structuredClone is used directly instead of canvas_manager's
      // cloneBlocks to avoid an import cycle (canvas_manager → session).
      const snapshot: SnapshotState = {
        snapshot_id: `snap_${randomBytes(4).toString("hex")}`,
        label: input.snapshot_label,
        created_at: new Date().toISOString(),
        blocks: structuredClone(canvas.blocks)
      };
      if (input.description !== undefined) {
        snapshot.description = input.description;
      }
      setSnapshot(session, snapshot); // same label overwrites
      deps.touchSession(input.session_handle);
      const blockItemCounts = {} as Record<BLOCK_KEY, number>;
      for (const key of BLOCK_KEYS) {
        blockItemCounts[key] = snapshot.blocks[key].length;
      }
      return toolResult({
        status: "SNAPSHOT_CREATED",
        snapshot_id: snapshot.snapshot_id,
        snapshot_label: snapshot.label,
        created_at: snapshot.created_at,
        block_item_counts: blockItemCounts
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_rollback",
    "以命名快照還原圖板（v1.2）：原子替換 session.canvas.blocks 為快照內容的深拷貝副本並更新 metadata.updated_at；快照保留，可重複回滾。還原後再修改圖板不會汙染快照。未知 snapshot_label 回傳 JSON-RPC 錯誤 4002 Snapshot_NotFound；未知 session 或 session 尚無圖板回傳 4003。輸出 { session_handle, restored_snapshot_label, restored_at, status: 'CANVAS_RESTORED' }。",
    canvasRollbackInput,
    (input) => {
      const session = requireActiveSession(deps.getSession, input.session_handle, true);
      // The shared gate (requireCanvas=true) already threw Session_No_Canvas;
      // this re-check only narrows the type for the canvas writes below
      // (same defensive pattern as bm_canvas_create).
      const canvas = session.canvas;
      if (canvas === null) {
        throw new ToolError(4003, "Session_No_Canvas");
      }
      // getSnapshot guards with Object.hasOwn, so prototype-chain labels
      // ("toString", "constructor", …) resolve to undefined instead of an
      // inherited member — rollback of a label that was never successfully
      // set fails cleanly with 4002 instead of corrupting the canvas.
      const snapshot = getSnapshot(session, input.snapshot_label);
      if (!snapshot) {
        // Unknown label: 4002 with the Snapshot_NotFound message (no new
        // error codes — reuses the canvas tools' not-found shape).
        throw new ToolError(4002, "Snapshot_NotFound");
      }
      // Atomic replace with a fresh deep copy so the stored snapshot stays
      // pristine for repeated rollbacks.
      const restoredAt = new Date().toISOString();
      canvas.blocks = structuredClone(snapshot.blocks);
      canvas.metadata.updated_at = restoredAt;
      // v2.1 R2 (bm-req-rollback-cache-invalidation): a rollback rewinds the
      // canvas, so any cached financial baseline no longer describes the
      // current canvas. Invalidate both cache fields so downstream composite
      // tools (pitch deck, multi-revenue simulation, composite stress) degrade
      // to percent-only templates instead of serving stale numbers. A cache-less
      // session is a no-op (fields stay undefined).
      session.last_simulation_params = undefined;
      session.last_simulation_result = undefined;
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "CANVAS_RESTORED",
        session_handle: input.session_handle,
        restored_snapshot_label: input.snapshot_label,
        restored_at: restoredAt
      });
    }
  );
}

/**
 * Register the pattern-KB tools (Task 4 of the BM orchestrator plan; Task 2
 * extends bm_pattern_search cross-library and adds bm_pattern_neighbors).
 *
 * Both are stateless (Spec 工具 3: no session_handle). An empty result set
 * surfaces as ToolError(4002, "Pattern_NotFound") from the engine and is
 * mapped to JSON-RPC 4002 by the shared override — per Review Focus #3 a
 * miss is an error, never an empty pattern list.
 */
export function registerPatternTools(server: McpServer): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_pattern_search",
    "檢索與比對商業模式知識庫（大清單 21 模式 + Gassmann 55 模型知識庫）。支援關鍵字 query（大清單比對模式名稱/核心邏輯/引導提示詞；Gassmann 卡比對中/英文名稱與核心概念；皆為不分大小寫的子字串比對）、來源 source（biglist21/gassmann55/all，預設 all 跨庫合併）、類別 category（Revenue/Platform/Operation/Strategy/ALL，僅適用大清單）、維度 dimension（Who/What/How/Why，僅適用 Gassmann 55）、精確卡號 pat_id（大小寫不拘，回傳單筆並附 neighbors）與顧客價值鏈脫鉤階段 decoupling_stage（跨庫統一過濾：大清單以單值比對，Gassmann 卡以 decoupling_stages 含該值）；無符合結果時回傳 JSON-RPC 錯誤 4002 Pattern_NotFound。",
    patternSearchInput,
    (input) => {
      const patterns = searchPatterns(input);
      return toolResult({
        status: "SUCCESS",
        count: patterns.length,
        query: input.query ?? null,
        category: input.category ?? null,
        decoupling_stage: input.decoupling_stage ?? null,
        source: input.source ?? null,
        dimension: input.dimension ?? null,
        pat_id: input.pat_id ?? null,
        patterns
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_pattern_neighbors",
    "查詢 Gassmann 55 模型知識庫中單一模式（pat_id，大小寫不拘）的完整資料，並解析其邊緣關係：combines_well_with（互補組合）與 opposite_to（相互對立），每筆含 pat_id、name_zh 與 concept（核心概念）。查無此 pat_id 時回傳 JSON-RPC 錯誤 4002 Pattern_NotFound；無邊緣關係時回傳空列表（非錯誤）。",
    patternNeighborsInput,
    (input) => {
      const pattern = lookupGassmann55(input.pat_id);
      if (!pattern) {
        throw new ToolError(4002, "Pattern_NotFound");
      }
      return toolResult({
        status: "SUCCESS",
        pat_id: pattern.pat_id,
        pattern: { ...pattern, db_source: "gassmann55" },
        neighbors: getPatternNeighbors(pattern)
      });
    }
  );
}

/**
 * Register the recombination trio (Task 5 of the BM orchestrator plan):
 * bm_pattern_recombine, bm_decoupling_analysis, bm_epicenter_ideation.
 *
 * All three require a live session handle; unknown or expired handles
 * surface ToolError(4003) — message split by cause since v1.6.1
 * (Session_Not_Found / Session_Expired) — via the shared override.
 * Wired into src/server.ts by Task 9.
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
    requireActiveSession(deps.getSession, handle);
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_pattern_recombine",
    "以 Gassmann 90% 重組法則融合 2-3 個商業模式：base_pattern_ids 可混用 21 清單模式名稱（支援不重複的子字串比對）與 gassmann55 的 PAT_XX 編號；偵測到 OPPOSITE_TO 對立邊採對抗路徑、COMBINES_WELL_WITH 互補邊採協同路徑，edge_type/edge_driven 報告驅動邊（涉及 21 清單時為 null/false），並產生 proposed_canvas_diffs：VALUE_PROPOSITION / REVENUE_STREAMS / KEY_RESOURCES / KEY_PARTNERS / COST_STRUCTURE 五區塊之 ADD 建議（block_name/action/items 結構，供填入 bm_canvas_update_block 使用）。可傳 innovation_goal 讓假說聚焦創新目標。未知或模糊的模式 id、數量不在 [2,3] 回傳 4002。",
    patternRecombineInput,
    (input) => {
      requireSession(input.session_handle);
      const baseRefs = resolveBasePatternRefs(input.base_pattern_ids);
      const result = recombineWithEdges(baseRefs, input.innovation_goal);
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
    "以創新震央（Resource-driven / Offer-driven / Customer-driven / Finance-driven / Multiple-epicenter-driven）發想：震央映射 4 維（Customer-driven→Who、Offer-driven→What、Resource-driven→How、Finance-driven→Why、Multiple-epicenter-driven→四維全映射），產生對應 .canvas 區塊的發想方向（pattern_refs 為 gassmann55 的真實 PAT_XX 編號，並附 name_zh 與 representative_companies 的 pattern_details）與全部 9 個區塊的 canvas_hints；可傳 constraints 約束條件。",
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
 * (unit economics). Wired into src/server.ts by Task 9.
 */
export function registerSimulatorTools(
  server: McpServer,
  deps: SimulatorToolDeps = { getSession, touchSession }
): void {
  function requireSession(handle: string) {
    requireActiveSession(deps.getSession, handle);
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_scenario_stress_test",
    "注入外部極端情境（COMPETITOR_PRICE_WAR / SUPPLY_CHAIN_SHOCK / CUSTOMER_CHURN_SPIKE / REGULATORY_RESTRICTION / FREE_SUBSTITUTE_LAUNCH / DECOUPLING_BREACH）執行 What-if 壓力測試：回傳情境名稱、依嚴重度（1–5，預設 3）縮放的區塊 shocks 與生存建議。未知 session 回傳 4003。",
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
    "單位經濟與財務模擬（財務機制 §二）：LTV = ARPU × GrossMargin% / churn（無毛利率輸入時假設 1.0）、LTV/CAC 與 CAC 回本期；基準 LTV/CAC ≥ 3.0 健康、< 1.0 不健康、回本 < 12 個月方可 HEALTHY。缺 arpu/cac/churn 回傳 INSUFFICIENT_DATA。未知 session 回傳 4003。v1.7（bm-req-nrr）：另輸出 nrr_pct（淨收入留存率）= (1 + monthly_expansion_rate − monthly_contraction_rate − churn)^12 × 100，健康帶 110–120%（財務機制 §二.4；verdict 下緣 ≥ 110%）；exp/contr 預設 0、schema 限 0..1。",
    financialSimulatorInput,
    (input) => {
      requireSession(input.session_handle);
      const result = financialSimulator({
        pricing_model: input.pricing_model,
        estimated_cac: input.estimated_cac,
        estimated_arpu: input.estimated_arpu,
        monthly_churn_rate: input.monthly_churn_rate,
        monthly_expansion_rate: input.monthly_expansion_rate,
        monthly_contraction_rate: input.monthly_contraction_rate,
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

/** Minimal deps seam for the simulation trio. v1.2 Task 2: bm_simulation_run
 *  touches session state only when an optional session_handle is provided
 *  (simulation cache); bm_sensitivity_analysis stays stateless. */
export interface SimulationToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the simulation family (Task 7 of the BM orchestrator plan, Skill
 * 4; v1.8 T5 adds bm_cash_percentiles after bm_sensitivity_analysis):
 * bm_simulation_run, bm_sensitivity_analysis, bm_cash_percentiles,
 * bm_simulation_feedback_loop.
 *
 * Wired into src/server.ts by Task 9.
 */
export function registerSimulationTools(
  server: McpServer,
  deps: SimulationToolDeps = { getSession, touchSession }
): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_simulation_run",
    "36 個月滾動財務模擬（Skill 4 第一步）：以 cac/arpu/churn/opex/starting_cash（及可選 initial_customers，非負整數，缺省時按 starting_cash 的 30% 投入 launch cohort）推算逐月獲客（active/12 假設）、流失、MRR 與現金餘額（期初現金扣除獲客投入後逐月滾動，每月再扣除新客獲客支出 new_customers × cac），並輸出複用單位經濟規則（LTV/CAC ≥ 3.0、CAC 回本 < 12 個月）的基準判定與首個轉負月份。另輸出融資里程碑判讀（可調水位）：水位基準由可選 fundraising_threshold_mode 決定（預設 fixed_opex，即當月固定 OPEX，與 v1.1 行為一致；total_outflow 為當月固定 OPEX＋當月獲客支出 new_customers × cac，launch cohort 期初扣款不進基準），預警月數由可選 fundraising_warning_months 決定（預設 3，整數 ≥ 1）；recommended_fundraising_month 為現金餘額首次低於預警月數 × 水位基準的月份（1-based，自第 1 個月起算，未觸發則為 null）；insolvent_at_launch 標示期初現金扣除 launch cohort 獲客投入後是否已為負。arpu/cac ≤ 0 等無效輸入回傳 -32602。可選 session_handle（v1.2）：提供時於成功執行後將本次參數與結果快取至該 session 並刷新其活躍時間（未知或過期 session 回傳 4003）；未提供時完全無狀態、不觸碰任何 session。v1.7（bm-req-nrr）：可選 monthly_expansion_rate / monthly_contraction_rate（0..1，預設 0）——MRR 改為 active(t)×arpu + active(t−1)×arpu×(exp − contr)（下界 0），並輸出 nrr_pct = (1 + exp − contr − churn)^min(12,months) × 100 與 benchmarks_met.nrr（≥ 110% 健康，財務機制 §二.4）。",
    simulationRunInput,
    (input) => {
      // v1.2 Task 2: optional session_handle enables the session cache.
      // Destructuring keeps the cached params free of the transport field.
      const { session_handle, ...params } = input;
      if (session_handle !== undefined) {
        const session = requireActiveSession(deps.getSession, session_handle);
        const result = runSimulation(params);
        session.last_simulation_params = params;
        session.last_simulation_result = result;
        deps.touchSession(session_handle);
        return toolResult({ status: "SUCCESS", ...result });
      }
      // Stateless path: no session_handle — no session state is read or
      // written (v1.1 behavior, pinned by regression tests).
      const result = runSimulation(params);
      return toolResult({ status: "SUCCESS", ...result });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_sensitivity_analysis",
    "蒙特卡洛敏感性分析（Skill 4 第二步）：在給定 cac/churn 區間內均勻採樣（mulberry32 種子隨機數，預設 1000 次試驗、上限 100000 次），回傳破產風險百分比（任一月現金 < 0）、逐月現金 P10/P50/P90 百分位，以及標示現金流最危險變量的 tornado 影響幅度。無效區間（須滿足 0 < lo < hi）回傳 -32602。除 cac/churn 區間與試驗次數外，其餘財務參數預設為引擎常量：arpu 100、月固定支出 25000、期初現金 100000（引擎內部先按期初現金的 30% 投入 launch cohort 獲客並自現金扣除，t=0 實際可用約 70000，破產風險與 tornado 均以此基線計算）、模擬期間 36 個月。v1.8（bm-req-tool-sensitivity）起可選 base 覆蓋（arpu／fixed_opex_monthly／starting_cash／months），未提供時行為與舊版恆等；可選 seed（整數）：提供時取樣確定性可重現，未提供時沿用時間種子（production 行為不變）。本工具無狀態，不需 session。",
    sensitivityInput,
    (input) => {
      // v1.8 (bm-req-tool-sensitivity): seed/base pass-through — omitted
      // seed/base keep the v1.7 behavior (time-seeded, engine-default base).
      const result = sensitivityAnalysis(input, input.seed);
      return toolResult({ status: "SUCCESS", ...result });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_cash_percentiles",
    "蒙地卡羅現金百分位（v1.8 T5，Skill 4 延伸）：對可選 variable_ranges 內的參數（cac／arpu／churn／opex，各 {low, high}；cac／arpu／opex 區間須滿足 0 < low < high，churn 須滿足 0 ≤ low < high ≤ 1）於每次試驗自區間均勻採樣（mulberry32 種子隨機數），未給區間的參數固定為顯式輸入值；每試驗跑一次與 bm_simulation_run 同規則的滾動 projection（launch cohort 按期初現金 30% 扣款、每月 active/12 獲客），收集逐月現金序列後輸出跨試驗的 P10／P50／P90 百分位（線性插值；三陣列長度＝months，各元素＝該月現金跨試驗百分位）與 insolvency_risk_pct（倒閉定義與 bm_sensitivity_analysis 鏡像：任一月現金 < 0）。預設 1000 次試驗（上限 100000）、months 預設 36（1..1200）。可選 seed（整數）：提供時輸出完全可重現，未提供時沿用時間種子。純顯式參數工具（design §5-7）：無 session_handle、不需 session。無效區間／無效輸入回傳 -32602。",
    cashPercentilesInput,
    (input) => {
      // v1.8 (bm-req-cash-percentiles): pure explicit-params tool — no
      // session_handle; seed passes through to the engine (omitted =
      // time-seeded, same production behavior as sensitivity).
      const result = cashPercentiles(input, input.seed);
      return toolResult({ status: "SUCCESS", ...result });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_simulation_feedback_loop",
    "模擬反饋迴路診斷（Skill 4 第三步）：診斷 A（CAC 回本 ≥ 12 個月）→【通路 CHANNELS】轉向 PLG 產品驅動增長；診斷 B（月流失率 > 8%）→【顧客關係 CUSTOMER_RELATIONSHIPS】導入 Lock-in 鎖入機制；診斷 C（runway < 6 個月）→【關鍵活動 KEY_ACTIVITIES】外包調降固定成本或【收益流 REVENUE_STREAMS】加入前置開辦費；健康時回傳空診斷數組。未知 session 回傳 4003。",
    feedbackLoopInput,
    (input) => {
      requireActiveSession(deps.getSession, input.session_handle);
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
 * Task 5/6/7 tools: raises 4003 with a cause-split message since v1.6.1
 * (Session_Not_Found / Session_Expired / Session_No_Canvas).
 *
 * Wired into src/server.ts by Task 9.
 */
export function registerHypothesisTools(
  server: McpServer,
  deps: HypothesisToolDeps = { getSession, touchSession }
): void {
  function requireCanvas(handle: string): Canvas {
    // requireCanvas=true guarantees a non-null canvas on return: the shared
    // gate throws Session_No_Canvas otherwise, so the non-null assertion is
    // unreachable in practice.
    return requireActiveSession(deps.getSession, handle, true).canvas!;
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_hypothesis_matrix",
    "假說矩陣（Skill 5 第一步）：從圖板空白/過薄區塊推導最危險假設與 MVP 驗證實驗——價值主張空白 → Landing Page 預售測試點擊率（Desirability）；收益流支撐不足 → A/B 定價測試驗證 ARPU（Viability）；關鍵活動/關鍵夥伴/關鍵資源過薄 → 可行性實驗（Feasibility）。任何圖板（含全空白或全填滿）皆回傳 ≥ 3 條假設與對應實驗。未知 session 或 session 尚無圖板回傳 4003。",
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

/** Minimal deps seam for the canvas render tool (reads session/canvas state). */
export interface CanvasRenderToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the canvas render tool (v1.1 Task 3 of the polish plan):
 * bm_canvas_render — renders the session canvas as a nine-block SVG document.
 *
 * Session-gated like the hypothesis pair: raises 4003 with a cause-split
 * message since v1.6.1 (Session_Not_Found / Session_Expired / Session_No_Canvas).
 *
 * Wired into src/server.ts alongside the other register functions.
 */
export function registerCanvasRenderTools(
  server: McpServer,
  deps: CanvasRenderToolDeps = { getSession, touchSession }
): void {
  function requireCanvas(handle: string): Canvas {
    // requireCanvas=true guarantees a non-null canvas on return: the shared
    // gate throws Session_No_Canvas otherwise, so the non-null assertion is
    // unreachable in practice.
    return requireActiveSession(deps.getSession, handle, true).canvas!;
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_canvas_render",
    "九宮格 SVG 渲染（v1.1）：將 session 圖板輸出為商業模式畫布 SVG——上排 關鍵夥伴/關鍵活動/價值主張/顧客關係/目標客群，下排 關鍵資源/通路/收益流/成本結構；依區塊完整度著色（空白區塊 #eeeeee、有內容區塊 #d4edda、標題列 #f5f5f5），每區塊最多顯示前 6 項、超過時以「⋯ 共 N 項」標記，所有文字均經 XML 跳脫。輸出 { status, svg, block_counts }，block_counts 為各區塊的項目數。未知 session 或 session 尚無圖板回傳 4003。",
    canvasRenderInput,
    (input) => {
      const canvas = requireCanvas(input.session_handle);
      const svg = renderCanvasSvg(canvas);
      const blockCounts = {} as Record<BLOCK_KEY, number>;
      for (const key of BLOCK_KEYS) {
        blockCounts[key] = canvas.blocks[key].length;
      }
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        svg,
        block_counts: blockCounts
      });
    }
  );
}

/** Minimal deps seam for the VPC tools (v1.8 T3/T4). */
export interface VpcToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the VPC tools (v1.8 T3/T4, bm-req-vpc-canvas + bm-req-vpc-render):
 *   bm_vpc_update_block — lazily creates session.vpc on the FIRST successful
 *     mutation (no standalone create tool) and writes one of the 7 VPC
 *     blocks; mirrors bm_canvas_update_block's XOR single/batch modes and
 *     whole-batch rollback (O2 documented semantics).
 *   bm_vpc_render — renders session.vpc as the three-column VPC SVG;
 *     output mirrors bm_canvas_render { status, svg, block_counts }.
 *
 * Session gate: the shared gate runs with requireCanvas=false — a VPC
 * session may legitimately exist without a BMC canvas. Unknown/expired
 * session → 4003 cause-split (Session_Not_Found / Session_Expired);
 * rendering before any VPC exists → 4003 cause "Session_No_Vpc"
 * (bm-req-error-message-semantics, mirrors the Session_No_Canvas pattern).
 *
 * No strict cross-item audit (design §5-1): reliever→pain / creator→gain /
 * job_type consistency are optional semantics; link_to_block_id may point
 * at BMC item ids and is never validated. VPC is deliberately NOT covered
 * by bm_canvas_snapshot/bm_canvas_rollback (v1.8 anti-goal — documented in
 * canvas_manager.ts and session.ts).
 *
 * Wired into src/server.ts alongside the other register functions.
 */
export function registerVpcTools(
  server: McpServer,
  deps: VpcToolDeps = { getSession, touchSession }
): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_vpc_update_block",
    "更新價值主張圖板（VPC）區塊（v1.8）。lazy creation：首次成功寫回時才建立 session 的 VPC（無獨立建立工具）；失败的呼叫不會留下空 VPC。二選一寫回模式（mirror bm_canvas_update_block）：單筆模式提供 block_name/action/items（ADD / REPLACE_ALL / REMOVE，block_name 限 VPC 七欄：CUSTOMER_JOBS / PAINS / GAINS / CUSTOMER_SEGMENTS / PRODUCTS_SERVICES / PAIN_RELIEVERS / GAIN_CREATORS）；批次模式提供 diffs（1–5 筆）依序逐筆套用，任一筆失敗則整批回滾並回 4001。REMOVE 先驗證 id 存在，不存在回 4001 並還原狀態。僅結構驗證——reliever→pain／creator→gain／job_type 一致性為選填語義不驗證，link_to_block_id 可指 BMC item id 且不強制。VPC 不纳入 snapshot/rollback 保護。成功後刷新 session 活躍時間；未知或過期 session 回傳 4003。",
    vpcUpdateBlockInput,
    (input) => {
      // requireCanvas=false: a VPC session may exist without a BMC canvas.
      const session = requireActiveSession(deps.getSession, input.session_handle, false);
      // Lazy creation (bm-req-vpc-canvas): build the VPC locally and attach
      // it to the session ONLY after the mutation succeeds — a failed call
      // never leaves an empty VPC shell behind. When a VPC already exists,
      // the engine mutates it in place and rolls back on failure, so the
      // stored state stays untouched either way.
      const vpc = session.vpc ?? createVpcCanvas(session);
      if (input.diffs !== undefined) {
        // Batch write-back mode: atomic across all diffs (O2 semantics).
        const blocks = applyVpcBatchDiff(vpc, input.diffs);
        session.vpc = vpc;
        deps.touchSession(input.session_handle);
        return toolResult({
          session_handle: input.session_handle,
          vpc_id: vpc.vpc_id,
          status: "UPDATED",
          blocks
        });
      }
      // Single-block mode — vpcUpdateBlockInput's schema guarantees all
      // three fields when `diffs` is absent (mutual exclusion enforced there).
      const items = updateVpcBlock(vpc, input.block_name!, input.action!, input.items!);
      session.vpc = vpc;
      deps.touchSession(input.session_handle);
      return toolResult({
        session_handle: input.session_handle,
        vpc_id: vpc.vpc_id,
        block_name: input.block_name,
        action: input.action,
        status: "UPDATED",
        items
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_vpc_render",
    "價值主張圖板（VPC）SVG 渲染（v1.8）：將 session 的 VPC 輸出為三欄 SVG——左欄價值主張（產品與服務／痛點緩解方案／收益創建方案）、中欄顧客側（顧客任務／痛點／收益，項目於 job_type 存在時加【功能】/【社交】/【情感】前綴）、右欄目標客群（單一高 block）。著色契約與 bm_canvas_render 一致（空白區塊 #eeeeee、有內容區塊 #d4edda、標題列 #f5f5f5），每區塊最多顯示前 6 項、超過時以「⋯ 共 N 項」標記，所有文字均經 XML 跳脫。輸出 { status, svg, block_counts }，block_counts 為各區塊的項目數。未知或過期 session 回傳 4003（Session_Not_Found／Session_Expired）；session 尚無 VPC 回傳 4003 Session_No_Vpc。",
    canvasRenderInput,
    (input) => {
      // requireCanvas=false: a VPC session may exist without a BMC canvas.
      const session = requireActiveSession(deps.getSession, input.session_handle, false);
      if (session.vpc === undefined) {
        // New cause for the existing 4003 code (bm-req-error-message-semantics):
        // mirrors the Session_No_Canvas split, VPC-flavored.
        throw new ToolError(4003, "Session_No_Vpc");
      }
      const svg = renderVpcSvg(session.vpc);
      const blockCounts = {} as Record<VPC_BLOCK_KEY, number>;
      for (const key of VPC_BLOCK_KEYS) {
        blockCounts[key] = session.vpc.blocks[key].length;
      }
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        svg,
        block_counts: blockCounts
      });
    }
  );
}

/** Minimal deps seam for the report tools (reads/writes session report state). */
export interface ReportToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the report tools (v1.1 Task 4 of the polish plan):
 * bm_report_generate — renders the session canvas into a single-file HTML
 * report (embedded SVG, inline CSS, 繁中 labels, A4 print-ready);
 * bm_report_finalize — locks the generated report.
 *
 * Session-gated like the canvas render tool: raises 4003 with a cause-split
 * message since v1.6.1 (Session_Not_Found / Session_Expired / Session_No_Canvas).
 * Logic conflicts raise 4001 with split messages since v1.6.1: generating
 * after the report has been finalized → "Report_Already_Finalized";
 * finalizing without a prior generate → "Report_Not_Generated".
 *
 * Idempotent re-finalize (v1.6.1, fixes the M1 carryover): finalizing an
 * already-finalized report returns the original finalized_at with
 * already_finalized: true — finalized_at is never re-stamped.
 *
 * Wired into src/server.ts alongside the other register functions.
 */
export function registerReportTools(
  server: McpServer,
  deps: ReportToolDeps = { getSession, touchSession }
): void {
  function requireSession(handle: string): SessionState {
    return requireActiveSession(deps.getSession, handle, true);
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_report_generate",
    "產生商業模式圖板 HTML 報告（v1.1）：將 session 圖板輸出為單一檔案 HTML——內嵌九宮格 SVG、內聯樣式、繁體中文標籤、A4 友善列印（@media print），不引用任何外部資源，所有文字均經 HTML 跳脫。每次產生版本號加 1；報告完稿（finalize）後不再生成（回傳 4001）。輸出 { status, version, generated_at, html }。未知 session 或 session 尚無圖板回傳 4003。",
    reportGenerateInput,
    (input) => {
      const session = requireSession(input.session_handle);
      if (session.report?.finalized) {
        throw new ToolError(4001, "Report_Already_Finalized");
      }
      const version = (session.report?.version ?? 0) + 1;
      const generatedAt = new Date().toISOString();
      const html = generateReportHtml(session);
      session.report = {
        version,
        generated_at: generatedAt,
        finalized: false,
        finalized_at: null,
        html
      };
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        version,
        generated_at: generatedAt,
        html
      });
    }
  );

  registerToolWithJsonRpcErrors(
    server,
    "bm_report_finalize",
    "完稿商業模式圖板 HTML 報告（v1.1）：鎖定目前已產生的報告（finalized=true）並記錄完稿時間 finalized_at；完稿後不可再生成新版本（回傳 4001）。尚未產生報告時完稿回傳 4001。對已完稿報告重複完稿為冪等：回傳原 finalized_at 與 already_finalized: true，不重新標記時間。輸出 { status, version, finalized_at, already_finalized? }。未知 session 回傳 4003。",
    reportFinalizeInput,
    (input) => {
      const session = requireSession(input.session_handle);
      if (session.report === undefined) {
        throw new ToolError(4001, "Report_Not_Generated");
      }
      if (session.report.finalized) {
        // Idempotent guard (v1.6.1): re-finalize returns the original
        // finalized_at with a flag — finalized_at means "the moment the
        // report was finalized" and is never re-stamped by a retry.
        // 刻意跳過 deps.touchSession：idempotent replay 不得延長 session TTL
        //（v1.6.1 決策 A；一般路徑於下方 finalize 成功後才 touch）。
        return toolResult({
          status: "SUCCESS",
          version: session.report.version,
          finalized_at: session.report.finalized_at,
          already_finalized: true
        });
      }
      session.report = finalizeReport(session.report);
      deps.touchSession(input.session_handle);
      return toolResult({
        status: "SUCCESS",
        version: session.report.version,
        finalized_at: session.report.finalized_at
      });
    }
  );
}

/** The five financial baseline fields (Q1 ratified priority); the quantitative
 *  tier requires all five to be finite numbers. */
const COMPOSITE_BASELINE_KEYS = [
  "starting_cash",
  "fixed_opex_monthly",
  "cac",
  "arpu",
  "monthly_churn_rate"
] as const;

/**
 * registerCompositeStressTools — v1.2 Task 4: bm_composite_stress_test.
 *
 * Financial-param resolution follows the Q1 ratified three-tier priority:
 *   1. explicit `financial` params in the tool call (merged over the cache);
 *   2. the session's last_simulation_params cache (written by
 *      bm_simulation_run, Task 2);
 *   3. otherwise the engine degrades to qualitative % impact statements plus
 *      a hint to run bm_simulation_run first.
 * The session gate is session-only (no canvas requirement): the tool is a
 * pure what-if over the stress baseline.
 *
 * Wired into src/server.ts alongside the other register functions.
 */
export function registerCompositeStressTools(
  server: McpServer,
  deps: { getSession: typeof getSession; touchSession: typeof touchSession } = {
    getSession,
    touchSession
  }
): void {
  function requireSession(handle: string): SessionState {
    // No canvas gate: composite stress legitimately runs on canvas-less
    // sessions (pinned by tests/composite_stress.test.ts).
    return requireActiveSession(deps.getSession, handle);
  }

  registerToolWithJsonRpcErrors(
    server,
    "bm_composite_stress_test",
    "複合壓力測試（v1.2）：將 2–4 個外部情境（同業價格戰、供應鏈衝擊、流失激增、監管限制、免費替代品啟動、脫鉤攻擊）疊加為『複合打擊』，計算 0–100 綜合脆弱度分數與分級（LOW／ELEVATED／HIGH／CRITICAL）；≥2 個情境影響同一財務指標時套用連鎖反應乘數（預設 1.2），係數表與 bm_scenario_stress_test 一致。財務基線優先順序：呼叫端顯式 financial 參數 → session 的 bm_simulation_run 快取 → 降級為純百分比影響敘事（附執行模擬提示）。基線完整時額外輸出壓力後現金投影（first_negative_month、recommended_fundraising_month、逐月軌跡）。輸出 { status, financial_param_source, composite_vulnerability_score, vulnerability_level, combined_impact_summary, impacted_blocks, recommendations, stressed_projection? }。未知 session 回傳 4003。",
    compositeStressInput,
    (input) => {
      const session = requireSession(input.session_handle);

      // Tier 2 (session cache) first, then tier 1 (explicit params) layered
      // on top; the engine decides quantitative vs degraded by completeness.
      const merged: Partial<Record<(typeof COMPOSITE_BASELINE_KEYS)[number], number>> = {};
      const cached = session.last_simulation_params;
      // v1.2 Task 5: the cache fields hold a union (single-stream |
      // composite); only the single-stream shape carries the baseline keys.
      if (cached !== undefined && "cac" in cached) {
        for (const key of COMPOSITE_BASELINE_KEYS) {
          merged[key] = cached[key];
        }
      }
      // An explicit `financial` object only counts as "explicit" when it
      // actually contributes a baseline value; `financial: {}` must not mask
      // a cached baseline (final-review hygiene fix).
      let explicitProvided = false;
      if (input.financial !== undefined) {
        for (const key of COMPOSITE_BASELINE_KEYS) {
          const value = input.financial[key];
          if (value !== undefined) {
            merged[key] = value;
            explicitProvided = true;
          }
        }
      }
      const hasCompleteBaseline = COMPOSITE_BASELINE_KEYS.every(
        (key) => typeof merged[key] === "number" && Number.isFinite(merged[key])
      );
      const baseline: CompositeFinancialBaseline | undefined = hasCompleteBaseline
        ? {
            starting_cash: merged.starting_cash as number,
            fixed_opex_monthly: merged.fixed_opex_monthly as number,
            cac: merged.cac as number,
            arpu: merged.arpu as number,
            monthly_churn_rate: merged.monthly_churn_rate as number
          }
        : undefined;

      const result = compositeStress({
        scenarios: input.scenarios,
        correlation_multiplier: input.correlation_multiplier,
        financial: baseline
      });

      const payload: Record<string, unknown> = {
        status: "SUCCESS",
        session_handle: input.session_handle,
        financial_param_source: hasCompleteBaseline
          ? explicitProvided
            ? "explicit"
            : "session_cache"
          : "none",
        composite_vulnerability_score: result.composite_vulnerability_score,
        vulnerability_level: result.vulnerability_level,
        combined_impact_summary: result.combined_impact_summary,
        impacted_blocks: result.impacted_blocks,
        recommendations: result.recommendations
      };

      // Quantitative tier only: project the stressed cash trajectory through
      // runSimulation (Task 1 waterline semantics apply by default).
      if (baseline !== undefined) {
        const stressed = runSimulation(
          stressedFinancialParams(baseline, result.combined_impact_summary)
        );
        payload.stressed_projection = {
          first_negative_month: stressed.first_negative_month,
          recommended_fundraising_month: stressed.recommended_fundraising_month,
          insolvent_at_launch: stressed.insolvent_at_launch,
          monthly: stressed.monthly
        };
      }

      deps.touchSession(input.session_handle);
      return toolResult(payload);
    }
  );
}

/** Minimal deps seam so tests could inject a different session store. */
export interface MultiRevenueToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the composite revenue tool (v1.2 Task 5):
 * bm_multi_revenue_simulation — a shared user pool billed by multiple
 * simultaneous revenue streams, each with independent churn (Boss Review §3).
 */
export function registerMultiRevenueTools(
  server: McpServer,
  deps: MultiRevenueToolDeps = { getSession, touchSession }
): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_multi_revenue_simulation",
    "複合收益流模擬（v1.2）：以統一用戶池同時執行多條收益流。Launch cohort＝floor(starting_cash × 30% ÷ shared_cac)，期初真實扣除獲客支出；未提供 shared_cac 時為免費成長模式（無付費 cohort，收益皆為 0）。每月新客＝floor(共享池規模 ÷ 12)；共享池以各收益流 monthly_churn_rate 的平均值流失，每條收益流另按自身流失率（未填視為 0）獨立流失其付費基數。SUBSCRIPTION／ADD_ON／PAY_PER_USE 以 arpu × 付費基數計費；PLATFORM_TAKE_RATE 以 gmv_per_user_monthly × take_rate × 付費基數計費，此形態必須同時提供 gmv_per_user_monthly 與 take_rate（缺 → -32602）。收益流至少一條且名稱需唯一；months 預設 36（1–1200）。輸出：blended_metrics（blended_arpu＝末月總收益 ÷ 末月池規模、blended_ltv、overall_ltv_cac_ratio、monthly_gmv_at_month_N；LTV/CAC 無法判定時為 null）、revenue_breakdown_month_N（動態 key，N＝實際月數；與固定別名 revenue_breakdown_final_month 同指末月逐流收益）、first_negative_month、recommended_fundraising_month（水位沿用預設：3 × fixed_opex_monthly；無風險時為 null）。session_handle 必填；未知或過期 session 回傳 4003；成功後將本次參數與結果寫入 session 快取並刷新活躍時間（快取寫入失敗不影響回傳）。",
    multiRevenueInput,
    (input) => {
      const { session_handle, ...params } = input;
      const session = requireActiveSession(deps.getSession, session_handle);
      const result = multiRevenueSimulation(params);
      // Cache write is best-effort (brief Step 4): a throwing session store
      // must never break the tool response.
      try {
        session.last_simulation_params = params;
        session.last_simulation_result = result;
      } catch {
        // Swallow: the response below is authoritative.
      }
      deps.touchSession(session_handle);
      return toolResult({ status: "SUCCESS", session_handle, ...result });
    }
  );
}

/** Minimal deps seam so tests could inject a different session store. */
export interface PitchDeckToolDeps {
  getSession: typeof getSession;
  touchSession: typeof touchSession;
}

/**
 * Register the pitch deck tool (v1.2 Task 6):
 * bm_pitch_deck_generate — 10-slide zh-TW pitch outline sourced from the
 * session canvas blocks, with financial params taken from the explicit
 * call params → session simulation cache → percentage-only degradation
 * template priority (Q1 ratification). The server never emits binary
 * files; pptx_export_ready_data hands off to the agent-side pptx skill.
 */
export function registerPitchDeckTools(
  server: McpServer,
  deps: PitchDeckToolDeps = { getSession, touchSession }
): void {
  registerToolWithJsonRpcErrors(
    server,
    "bm_pitch_deck_generate",
    "簡報產生（v1.2 Task 6）：以 session 圖板（9 宮格框架）內容產生 10 頁繁體中文募資簡報大綱（問題與機會、解決方案、市場機會、商業模式、單位經濟、財務預測、市場證據、競爭格局、團隊、資金需求）。財務參數優先序（Q1 核定）：呼叫參數（ask_amount、use_of_funds_breakdown）→ session 模擬快取（bm_simulation_run／bm_multi_revenue_simulation 寫入的 last_simulation_params／last_simulation_result）→ 僅百分比降級模板（附提示：建議先呼叫 bm_simulation_run 執行財務模擬以取得精確數值）。輸出：presentation_title、target_audience（VC_SEED／VC_SERIES_A／ANGEL_INVESTOR／CORPORATE_BOARD，非法值 → -32602）、slides（slide_number、title、key_bullets、source_canvas_blocks、speaker_notes，第 4 頁商業模式附 financial_evidence）、pptx_export_ready_data（recommended_template＝zh-tw-pitch-standard、total_slides）；伺服器端不輸出二進位檔，pptx 由 agent 端 skill 依 export-ready 資料生成。session_handle 必填；未知、過期或尚無圖板的 session 回傳 4003。",
    pitchDeckInput,
    (input) => {
      const { session_handle, ...opts } = input;
      const session = requireActiveSession(deps.getSession, session_handle, true);
      const deck = generatePitchDeck(session, opts);
      deps.touchSession(session_handle);
      return toolResult({
        status: "SUCCESS",
        session_handle,
        ...deck
      });
    }
  );
}

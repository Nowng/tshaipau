/**
 * Recombination trio engine (Task 5 of the BM orchestrator plan).
 *
 * bm_pattern_recombine  — Gassmann 90% rule: force-fuse 2-3 KB patterns into
 *                         a new combined model with cross hypotheses.
 * bm_decoupling_analysis — Thales Teixeira's Customer Value Journey (CVC):
 *                         aggregate step costs by stage, surface friction
 *                         points with pattern-derived suggestions, and flag
 *                         the biggest gap.
 * bm_epicenter_ideation — 5 innovation epicenters (store decision
 *                         bm-dd-epicenter-5th adds Multiple-epicenter-driven)
 *                         map to canvas blocks; directions reference KB
 *                         patterns whose triggers match the block's keyword
 *                         set.
 *
 * Domain misses throw ToolError(4002, ...); the shared JSON-RPC override in
 * src/handlers/tools.ts maps them to the matching error code.
 */

import { loadPatterns, type Pattern } from "./pattern_db.js";
import { ToolError } from "./errors.js";
import {
  BLOCK_KEYS,
  CVC_STAGES,
  type BLOCK_KEY,
  type COST_TYPE,
  type CVC_STAGE,
  type EPICENTER
} from "../schema/bm_schemas.js";

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export interface CombinedModel {
  name: string;
  core_logic: string;
  sources: string[];
  mcp_prompt_trigger: string;
}

export interface RecombineResult {
  combined_model: CombinedModel;
  hypotheses: string[];
}

export interface DecouplingStep {
  stage: CVC_STAGE;
  activity_name: string;
  cost_type: COST_TYPE;
}

export interface FrictionPoint {
  stage: CVC_STAGE;
  activity_name: string;
  cost_type: COST_TYPE;
  suggestion: string;
}

export interface DecouplingResult {
  total_cost_by_stage: Record<string, number>;
  friction_points: FrictionPoint[];
  biggest_gap: { stage: CVC_STAGE };
}

export interface IdeationDirection {
  angle: string;
  pattern_refs: string[];
}

export interface IdeationResult {
  ideation_directions: IdeationDirection[];
  canvas_hints: Record<BLOCK_KEY, string>;
}

// ---------------------------------------------------------------------------
// bm_pattern_recombine — Gassmann 90% recombination
// ---------------------------------------------------------------------------

/**
 * Resolve base_pattern_ids (model_id_name) to KB patterns, preserving request
 * order. 4002 when any id is unknown or the count is outside [2,3].
 */
export function resolveBasePatterns(ids: string[]): Pattern[] {
  if (ids.length < 2 || ids.length > 3) {
    throw new ToolError(4002, "Pattern_NotFound: recombine requires 2 to 3 base patterns");
  }
  const patterns = loadPatterns();
  return ids.map((id) => {
    const match = patterns.find((p) => p.model_id_name === id);
    if (!match) {
      throw new ToolError(4002, `Pattern_NotFound: unknown base_pattern_id "${id}"`);
    }
    return match;
  });
}

/**
 * Force-fuse 2-3 patterns per Gassmann's 90% rule: take the essence of each
 * and let the overlap spark a new combined model. The optional innovation
 * goal is echoed into every hypothesis so the agent's next prompt can steer
 * the fusion.
 */
export function recombine(basePatterns: Pattern[], goal?: string): RecombineResult {
  if (basePatterns.length < 2 || basePatterns.length > 3) {
    throw new ToolError(4002, "Pattern_NotFound: recombine requires 2 to 3 base patterns");
  }

  const name = basePatterns.map((p) => p.model_id_name).join(" × ");
  const core_logic = `以 Gassmann 90% 重組法則強制融合：${basePatterns
    .map((p) => p.core_logic)
    .join("；")}`;
  const sources = basePatterns.map((p) => p.model_id_name);
  const mcp_prompt_trigger = basePatterns.map((p) => p.mcp_prompt_trigger).join("；");

  const goalText = goal ? `（創新目標：${goal}）` : "";
  const hypotheses: string[] = [];
  for (let i = 0; i < basePatterns.length; i++) {
    for (let j = i + 1; j < basePatterns.length; j++) {
      const a = basePatterns[i];
      const b = basePatterns[j];
      hypotheses.push(
        `若將「${a.model_id_name}」與「${b.model_id_name}」強迫交叉重組${goalText}，` +
          `預期可激發兼具「${a.core_logic}」與「${b.core_logic}」要點的突破性方案。`
      );
    }
  }

  return {
    combined_model: { name, core_logic, sources, mcp_prompt_trigger },
    hypotheses
  };
}

// ---------------------------------------------------------------------------
// bm_decoupling_analysis — CVC cost aggregation + friction suggestions
// ---------------------------------------------------------------------------

/**
 * Aggregate CVC steps into per-stage cost totals, attach a pattern-derived
 * suggestion to every step, and flag the biggest gap (highest cost stage;
 * ties resolve to the earliest stage in CVC order).
 *
 * Cost units: step count per stage. The input carries no monetary weights
 * (the spec defines none), so each step counts as 1 cost unit; cost_type is
 * preserved on the friction point for downstream qualitative weighting.
 */
export function decouplingAnalysis(steps: DecouplingStep[]): DecouplingResult {
  if (steps.length === 0) {
    throw new ToolError(4002, "Decoupling_Steps_Empty: industry_cvc_steps must not be empty");
  }

  const total_cost_by_stage: Record<string, number> = {};
  for (const stage of CVC_STAGES) {
    const count = steps.filter((s) => s.stage === stage).length;
    if (count > 0) {
      total_cost_by_stage[stage] = count;
    }
  }

  const patterns = loadPatterns();
  const friction_points: FrictionPoint[] = steps.map((s) => {
    const stagePatterns = patterns.filter((p) => p.decoupling_stage === s.stage);
    const suggestion =
      stagePatterns.length > 0
        ? stagePatterns[0].mcp_prompt_trigger
        : `針對 ${s.stage} 階段的「${s.activity_name}」，檢視是否有可解構的成本破口。`;
    return { ...s, suggestion };
  });

  // Highest total; CVC order guarantees deterministic tie-breaking.
  let biggest_gap: CVC_STAGE = CVC_STAGES[0];
  let max = -1;
  for (const stage of CVC_STAGES) {
    const cost = total_cost_by_stage[stage] ?? 0;
    if (cost > max) {
      max = cost;
      biggest_gap = stage;
    }
  }

  return { total_cost_by_stage, friction_points, biggest_gap: { stage: biggest_gap } };
}

// ---------------------------------------------------------------------------
// bm_epicenter_ideation — 5 epicenters → canvas-block directions
// ---------------------------------------------------------------------------

const EPICENTER_LABELS: Record<EPICENTER, string> = {
  "Resource-driven": "資源驅動",
  "Offer-driven": "價值主張驅動",
  "Customer-driven": "顧客驅動",
  "Finance-driven": "財務驅動",
  "Multiple-epicenter-driven": "多震央驅動"
};

/** Primary canvas blocks per epicenter (Spec §工具 6 + store decision bm-dd-epicenter-5th). */
const EPICENTER_BLOCKS: Record<Exclude<EPICENTER, "Multiple-epicenter-driven">, BLOCK_KEY[]> = {
  "Resource-driven": ["KEY_RESOURCES", "KEY_ACTIVITIES"],
  "Offer-driven": ["VALUE_PROPOSITION", "REVENUE_STREAMS"],
  "Customer-driven": ["CUSTOMER_SEGMENTS", "CUSTOMER_RELATIONSHIPS"],
  "Finance-driven": ["REVENUE_STREAMS", "CUSTOMER_SEGMENTS"]
};

/** Per-block guidance text used for angles and primary-block canvas hints. */
const BLOCK_GUIDANCE: Record<BLOCK_KEY, string> = {
  KEY_RESOURCES: "盤點獨特資產、數據、專利或閒置產能，思考對外開放或重新配置的可能性。",
  KEY_ACTIVITIES: "檢視關鍵活動是否可外包、自動化，或重組為難以複製的核心流程。",
  VALUE_PROPOSITION: "專注創造全新品級的價值主張，或翻轉既有交付方式（全包式、成果式）。",
  REVENUE_STREAMS: "翻轉計價與收費結構：訂閱、免費增值、成果計酬或拆解計價。",
  CUSTOMER_SEGMENTS: "切入過往被忽視的小眾或邊緣客群（Non-customers）。",
  CUSTOMER_RELATIONSHIPS: "設計鎖入與轉移成本機制，深化顧客關係與留存。",
  CHANNELS: "檢視通路直連化（D2C）與通路結構翻轉的可能性。",
  KEY_PARTNERS: "重組夥伴網絡：生態系、第三方開發者或異業聯盟。",
  COST_STRUCTURE: "翻轉成本結構：固定成本變動化或邊際成本極小化。"
};

/**
 * Keywords per block used to pick KB patterns for the epicenter direction.
 * Matched against core_logic + mcp_prompt_trigger + revenue_cost_structure +
 * key_success_factors of each pattern.
 */
const BLOCK_KEYWORDS: Record<BLOCK_KEY, string[]> = {
  KEY_RESOURCES: ["資源", "資產", "數據", "產能", "平台", "生態系", "授權", "智慧財產", "品牌"],
  KEY_ACTIVITIES: ["活動", "流程", "外包", "自動化", "製造", "營運", "研發", "眾包", "內容"],
  VALUE_PROPOSITION: ["價值主張", "全新", "新品類", "免費", "訂閱", "價值", "誘因", "體驗"],
  REVENUE_STREAMS: ["收費", "計價", "營收", "訂閱", "免費增值", "抽成", "授權金", "分潤", "定價"],
  CUSTOMER_SEGMENTS: ["客群", "顧客", "客戶", "利基", "大眾", "邊緣", "非顧客", "市場", "用戶"],
  CUSTOMER_RELATIONSHIPS: ["關係", "留存", "忠誠", "鎖入", "轉移成本", "會員", "社群", "黏著", "顧客"],
  CHANNELS: ["通路", "銷售", "電商", "實體", "網路", "行銷", "分銷", "直連", "店面"],
  KEY_PARTNERS: ["夥伴", "合作", "聯盟", "生態系", "第三方", "供應鏈", "通路商", "聯名", "合作夥伴"],
  COST_STRUCTURE: ["成本", "結構", "變動", "固定", "邊際", "規模", "效率", "閒置", "共享"]
};

function patternSearchText(p: Pattern): string {
  return [
    p.core_logic,
    p.mcp_prompt_trigger,
    p.revenue_cost_structure,
    p.key_success_factors.join("、")
  ].join(" ");
}

/** KB pattern ids for a block, filtered by keyword; falls back to the first pattern. */
function patternsForBlock(block: BLOCK_KEY): string[] {
  const keywords = BLOCK_KEYWORDS[block];
  const matches = loadPatterns()
    .filter((p) => {
      const text = patternSearchText(p);
      return keywords.some((kw) => text.includes(kw));
    })
    .map((p) => p.model_id_name);
  if (matches.length > 0) {
    return matches;
  }
  // Defensive fallback: every block currently has matches; guarantee non-empty.
  const all = loadPatterns();
  return all.length > 0 ? [all[0].model_id_name] : [];
}

function directionsForBlock(epicenterLabel: string, block: BLOCK_KEY): IdeationDirection {
  const angle = `${epicenterLabel} × ${block}：${BLOCK_GUIDANCE[block]}`;
  return { angle, pattern_refs: patternsForBlock(block) };
}

/**
 * Generate ideation directions from an epicenter. Each direction pairs the
 * epicenter's perspective with a primary canvas block and references KB
 * patterns whose trigger text matches the block's keywords. canvas_hints
 * covers all 9 blocks: primary blocks get targeted guidance, the rest get a
 * maintenance hint; any caller constraints are surfaced in the hints.
 */
export function epicenterIdeation(epicenter: EPICENTER, constraints?: string[]): IdeationResult {
  const label = EPICENTER_LABELS[epicenter];
  const ideation_directions: IdeationDirection[] = [];

  if (epicenter === "Multiple-epicenter-driven") {
    // Cross-epicenter: one direction per base epicenter, blocks unioned.
    for (const base of Object.keys(EPICENTER_BLOCKS) as (keyof typeof EPICENTER_BLOCKS)[]) {
      for (const block of EPICENTER_BLOCKS[base]) {
        const d = directionsForBlock(`${label}｜${EPICENTER_LABELS[base]}`, block);
        ideation_directions.push({ angle: `跨震央整合：${d.angle}`, pattern_refs: d.pattern_refs });
      }
    }
  } else {
    for (const block of EPICENTER_BLOCKS[epicenter]) {
      ideation_directions.push(directionsForBlock(label, block));
    }
  }

  const constraintNote =
    constraints && constraints.length > 0 ? ` 並納入約束：${constraints.join("、")}。` : "";
  const canvas_hints = {} as Record<BLOCK_KEY, string>;
  const primary = new Set<BLOCK_KEY>(
    ideation_directions.flatMap((d) => {
      // Recover the block from the angle's "× BLOCK" segment when present.
      const m = d.angle.match(/× ([A-Z_]+)/);
      return m ? [m[1] as BLOCK_KEY] : [];
    })
  );
  for (const block of BLOCK_KEYS) {
    canvas_hints[block] = primary.has(block)
      ? `${label}主軸區塊：${BLOCK_GUIDANCE[block]}${constraintNote}`
      : `非本次震央主軸區塊：維持現有設定，並確認其對「${label}」的支撐方式。${constraintNote}`;
  }

  return { ideation_directions, canvas_hints };
}
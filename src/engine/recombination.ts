/**
 * Recombination trio engine (Task 5 of the BM orchestrator plan, extended by
 * Task 3 of the Gassmann 55-Model KB integration — Phase C).
 *
 * bm_pattern_recombine  — Gassmann 90% rule: force-fuse 2-3 KB patterns into
 *                         a new combined model with cross hypotheses. Task 3
 *                         adds mixed-library resolution (21-lib names/ids AND
 *                         gassmann55 PAT_XX ids), edge-driven paths
 *                         (OPPOSITE_TO → adversarial, COMBINES_WELL_WITH →
 *                         synergy) and proposed_canvas_diffs shaped for
 *                         bm_canvas_update_block.
 * bm_decoupling_analysis — Thales Teixeira's Customer Value Journey (CVC):
 *                         aggregate step costs by stage, surface friction
 *                         points with pattern-derived suggestions, and flag
 *                         the biggest gap.
 * bm_epicenter_ideation — 5 innovation epicenters (store decision
 *                         bm-dd-epicenter-5th adds Multiple-epicenter-driven)
 *                         map to canvas blocks AND to dimensions (Task 3:
 *                         Customer-driven→Who, Offer-driven→What,
 *                         Resource-driven→How, Finance-driven→Why,
 *                         Multiple→all four); directions reference real
 *                         gassmann55 PAT_XX ids with name_zh and
 *                         representative_companies alongside.
 *
 * Domain misses throw ToolError(4002, ...); the shared JSON-RPC override in
 * src/handlers/tools.ts maps them to the matching error code.
 */

import {
  getPatternNeighbors,
  loadGassmann55,
  loadPatterns,
  lookupGassmann55,
  type GassmannPattern,
  type Pattern
} from "./pattern_db.js";
import { ToolError } from "./errors.js";
import {
  BLOCK_KEYS,
  CVC_STAGES,
  DIMENSIONS,
  type BLOCK_KEY,
  type COST_TYPE,
  type CVC_STAGE,
  type DIMENSION,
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

// ---------------------------------------------------------------------------
// bm_pattern_recombine — Gassmann 90% recombination (Task 3: edge-driven)
// ---------------------------------------------------------------------------

/** A resolved base pattern, tagged with the library it came from (M1 gate). */
export type BasePatternRef =
  | { db_source: "biglist21"; pattern: Pattern }
  | { db_source: "gassmann55"; pattern: GassmannPattern };

/** Edge relationship driving the recombination; null when undetectable. */
export type EdgeType = "opposite" | "synergy" | "none";

/** One concrete canvas suggestion — shaped for bm_canvas_update_block items. */
export interface CanvasDiffItem {
  text: string;
  tags?: string[];
}

export interface ProposedCanvasDiff {
  block_name: BLOCK_KEY;
  action: "ADD";
  items: CanvasDiffItem[];
}

export interface ExtendedRecombineResult extends RecombineResult {
  edge_type: EdgeType | null;
  edge_driven: boolean;
  proposed_canvas_diffs: ProposedCanvasDiff[];
}

/** The 5 blocks proposed_canvas_diffs may target (brief Task 3). */
export const CANVAS_DIFF_BLOCKS: BLOCK_KEY[] = [
  "VALUE_PROPOSITION",
  "REVENUE_STREAMS",
  "KEY_RESOURCES",
  "KEY_PARTNERS",
  "COST_STRUCTURE"
];

/**
 * Resolve base_pattern_ids to library-tagged pattern refs, preserving request
 * order. 4002 when any id is unknown/ambiguous or the count is outside [2,3].
 *
 * Resolution order per id:
 *   1. exact PAT id (trim + case-insensitive) → gassmann55 card;
 *   2. exact biglist21 model_id_name;
 *   3. case-insensitive substring against biglist21 model_id_names — accepted
 *      only when exactly one pattern matches (multiple matches → ambiguous,
 *      4002 naming the bad id).
 */
export function resolveBasePatternRefs(ids: string[]): BasePatternRef[] {
  if (ids.length < 2 || ids.length > 3) {
    throw new ToolError(4002, "Pattern_NotFound: recombine requires 2 to 3 base patterns");
  }
  const patterns = loadPatterns();
  return ids.map((raw) => {
    const id = raw.trim();
    const gassmann = lookupGassmann55(id);
    if (gassmann) {
      return { db_source: "gassmann55" as const, pattern: gassmann };
    }
    const exact = patterns.find((p) => p.model_id_name === id);
    if (exact) {
      return { db_source: "biglist21" as const, pattern: exact };
    }
    const needle = id.toLowerCase();
    const hits = needle
      ? patterns.filter((p) => p.model_id_name.toLowerCase().includes(needle))
      : [];
    if (hits.length === 1) {
      return { db_source: "biglist21" as const, pattern: hits[0] };
    }
    if (hits.length > 1) {
      throw new ToolError(
        4002,
        `Pattern_NotFound: ambiguous base_pattern_id "${raw}" (matches ${hits.length} biglist21 patterns)`
      );
    }
    throw new ToolError(4002, `Pattern_NotFound: unknown base_pattern_id "${raw}"`);
  });
}

/** Display name: biglist21 model_id_name; gassmann55 "PAT_XX 名稱". */
function displayName(ref: BasePatternRef): string {
  return ref.db_source === "biglist21"
    ? ref.pattern.model_id_name
    : `${ref.pattern.pat_id} ${ref.pattern.name_zh}`;
}

/** Essence text per library: biglist21 core_logic vs gassmann55 核心概念. */
function coreTextOf(ref: BasePatternRef): string {
  return ref.db_source === "biglist21" ? ref.pattern.core_logic : ref.pattern.core_concept;
}

/** Trigger text per library: biglist21 mcp_prompt_trigger vs gassmann55 核心概念. */
function triggerTextOf(ref: BasePatternRef): string {
  return ref.db_source === "biglist21" ? ref.pattern.mcp_prompt_trigger : ref.pattern.core_concept;
}

/**
 * Edge type between two gassmann55 cards, symmetrized (either side's edge
 * list counts). Uses the Task 2 exported helper getPatternNeighbors rather
 * than re-reading raw edge ids. Returns null when neither edge exists.
 */
function pairEdge(a: GassmannPattern, b: GassmannPattern, kb: GassmannPattern[]): EdgeType | null {
  const aId = a.pat_id.toLowerCase();
  const bId = b.pat_id.toLowerCase();
  const neighborsA = getPatternNeighbors(a, kb);
  const neighborsB = getPatternNeighbors(b, kb);
  const opposite =
    neighborsA.opposite_to.some((n) => n.pat_id.toLowerCase() === bId) ||
    neighborsB.opposite_to.some((n) => n.pat_id.toLowerCase() === aId);
  if (opposite) {
    return "opposite";
  }
  const synergy =
    neighborsA.combines_well_with.some((n) => n.pat_id.toLowerCase() === bId) ||
    neighborsB.combines_well_with.some((n) => n.pat_id.toLowerCase() === aId);
  return synergy ? "synergy" : null;
}

/**
 * Edge-driven recombination. Edge detection is gated on db_source (M1 note):
 * biglist21 carries no edge data, so ANY biglist21 involvement yields
 * edge_type null / edge_driven false. With 2-3 gassmann55 cards, every pair's
 * edge is checked; opposite takes priority over synergy across pairs.
 *
 * Path wording: opposite → adversarial (對抗) framing; synergy → complementary
 * (協同) framing; otherwise/none → the legacy 強制融合 path (pure biglist21
 * output stays byte-identical to the pre-Task-3 recombine()).
 */
export function recombineWithEdges(refs: BasePatternRef[], goal?: string): ExtendedRecombineResult {
  if (refs.length < 2 || refs.length > 3) {
    throw new ToolError(4002, "Pattern_NotFound: recombine requires 2 to 3 base patterns");
  }
  const kb = loadGassmann55();
  const anyBiglist = refs.some((r) => r.db_source === "biglist21");

  let edgeType: EdgeType | null = null;
  if (!anyBiglist) {
    const pairTypes: (EdgeType | null)[] = [];
    for (let i = 0; i < refs.length; i++) {
      for (let j = i + 1; j < refs.length; j++) {
        const a = refs[i];
        const b = refs[j];
        pairTypes.push(
          a.db_source === "gassmann55" && b.db_source === "gassmann55"
            ? pairEdge(a.pattern, b.pattern, kb)
            : null
        );
      }
    }
    if (pairTypes.includes("opposite")) {
      edgeType = "opposite";
    } else if (pairTypes.includes("synergy")) {
      edgeType = "synergy";
    } else {
      edgeType = "none";
    }
  }
  const edgeDriven = edgeType === "opposite" || edgeType === "synergy";

  const names = refs.map(displayName);
  const coreTexts = refs.map(coreTextOf);
  const name = names.join(" × ");
  const prefix =
    edgeType === "opposite"
      ? "以 Gassmann 90% 重組法則對抗重組（OPPOSITE_TO 對立路徑）："
      : edgeType === "synergy"
        ? "以 Gassmann 90% 重組法則協同重組（COMBINES_WELL_WITH 互補路徑）："
        : "以 Gassmann 90% 重組法則強制融合：";
  const core_logic = `${prefix}${coreTexts.join("；")}`;
  const sources = names;
  const mcp_prompt_trigger = refs.map(triggerTextOf).join("；");

  const goalText = goal ? `（創新目標：${goal}）` : "";
  const hypotheses: string[] = [];
  for (let i = 0; i < refs.length; i++) {
    for (let j = i + 1; j < refs.length; j++) {
      const a = refs[i];
      const b = refs[j];
      const edge =
        a.db_source === "gassmann55" && b.db_source === "gassmann55"
          ? pairEdge(a.pattern, b.pattern, kb)
          : null;
      if (edge === "opposite") {
        hypotheses.push(
          `「${names[i]}」與「${names[j]}」互為對立模式（OPPOSITE_TO），採對抗路徑將兩者${goalText}對立重組：` +
            `把兩極張力並置衝突，預期可激發翻轉既有假設的突破性方案。`
        );
      } else if (edge === "synergy") {
        hypotheses.push(
          `「${names[i]}」與「${names[j]}」具互補組合關係（COMBINES_WELL_WITH），採協同路徑將兩者${goalText}互補重組，` +
            `預期可激發兼具「${coreTexts[i]}」與「${coreTexts[j]}」要點的加乘方案。`
        );
      } else {
        hypotheses.push(
          `若將「${names[i]}」與「${names[j]}」強迫交叉重組${goalText}，` +
            `預期可激發兼具「${coreTexts[i]}」與「${coreTexts[j]}」要點的突破性方案。`
        );
      }
    }
  }

  return {
    combined_model: { name, core_logic, sources, mcp_prompt_trigger },
    hypotheses,
    edge_type: edgeType,
    edge_driven: edgeDriven,
    proposed_canvas_diffs: buildCanvasDiffs(refs)
  };
}

/** Legacy 21-lib-only entry point; delegates to recombineWithEdges. */
export function recombine(basePatterns: Pattern[], goal?: string): RecombineResult {
  const extended = recombineWithEdges(
    basePatterns.map((p) => ({ db_source: "biglist21" as const, pattern: p })),
    goal
  );
  return { combined_model: extended.combined_model, hypotheses: extended.hypotheses };
}

/**
 * Resolve base_pattern_ids (model_id_name) to KB patterns, preserving request
 * order. 4002 when any id is unknown or the count is outside [2,3].
 *
 * Legacy 21-lib-only resolver — kept for backward compatibility; new callers
 * (bm_pattern_recombine) use resolveBasePatternRefs for mixed-library ids.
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

// ---------------------------------------------------------------------------
// proposed_canvas_diffs — concrete ADD suggestions per diff block
// ---------------------------------------------------------------------------

/**
 * Per-item text for one block × pattern. Gassmann55 items derive from 核心概念
 * (the card carries no revenue field — noted for the controller), plus
 * representative companies for KEY_PARTNERS and decoupling_stages for
 * COST_STRUCTURE. Biglist21 items derive from core_logic /
 * revenue_cost_structure / key_success_factors / representative_companies /
 * decoupling_stage (M1: singular stage field on biglist21).
 */
function diffItemText(ref: BasePatternRef, block: BLOCK_KEY): string {
  const name = displayName(ref);
  if (ref.db_source === "biglist21") {
    const p = ref.pattern;
    switch (block) {
      case "VALUE_PROPOSITION":
        return `【${name}】價值主張切入：${p.core_logic}`;
      case "REVENUE_STREAMS":
        return `【${name}】收益流設計：${p.revenue_cost_structure}`;
      case "KEY_RESOURCES":
        return `【${name}】關鍵資源盤點：${p.key_success_factors.join("、")}`;
      case "KEY_PARTNERS":
        return `【${name}】夥伴候選與結盟方向：${p.representative_companies.join("、")}`;
      case "COST_STRUCTURE":
        return `【${name}】成本結構檢視（CVC 脫鉤階段：${p.decoupling_stage}）：${p.core_logic}`;
      default:
        return `【${name}】${BLOCK_GUIDANCE[block]}`;
    }
  }
  const g = ref.pattern;
  switch (block) {
    case "VALUE_PROPOSITION":
      return `【${name}】價值主張切入：${g.core_concept}`;
    case "REVENUE_STREAMS":
      return `【${name}】收益流設計：${g.core_concept}`;
    case "KEY_RESOURCES":
      return `【${name}】關鍵資源盤點：${g.core_concept}`;
    case "KEY_PARTNERS":
      return `【${name}】夥伴候選與結盟方向：${g.representative_companies.join("、")}`;
    case "COST_STRUCTURE":
      return `【${name}】成本結構檢視（CVC 脫鉤階段：${g.decoupling_stages.join("、")}）：${g.core_concept}`;
    default:
      return `【${name}】${BLOCK_GUIDANCE[block]}`;
  }
}

/** One ADD diff per CANVAS_DIFF_BLOCKS block, one item per base pattern. */
function buildCanvasDiffs(refs: BasePatternRef[]): ProposedCanvasDiff[] {
  return CANVAS_DIFF_BLOCKS.map((block) => ({
    block_name: block,
    action: "ADD" as const,
    items: refs.map((ref) => ({
      text: diffItemText(ref, block),
      tags: [displayName(ref), ref.db_source]
    }))
  }));
}

// ---------------------------------------------------------------------------
// bm_decoupling_analysis — CVC cost aggregation + friction suggestions
// ---------------------------------------------------------------------------

/**
 * Aggregate CVC steps into per-stage cost totals, attach a pattern-derived
 * suggestion to every step, and flag the biggest gap (highest cost stage;
 * ties resolve to the earliest stage in CVC order).
 *
 * Cost units: step count per stage. The input carries no monetary weights (the
 * spec defines none), so each step counts as 1 cost unit; cost_type is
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
// bm_epicenter_ideation — epicenter → dimension + canvas-block directions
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

/** Epicenter → dimension mapping (Task 3 brief). */
const EPICENTER_DIMENSIONS: Record<Exclude<EPICENTER, "Multiple-epicenter-driven">, DIMENSION[]> = {
  "Customer-driven": ["Who"],
  "Offer-driven": ["What"],
  "Resource-driven": ["How"],
  "Finance-driven": ["Why"]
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
 * Keywords per block used to rank gassmann55 cards for the epicenter
 * direction (Task 3: matched against name_zh + name_en + core_concept).
 */
const BLOCK_KEYWORDS: Record<BLOCK_KEY, string[]> = {
  KEY_RESOURCES: ["資源", "資產", "數據", "產能", "平臺", "生態系", "授權", "智慧財產", "品牌"],
  KEY_ACTIVITIES: ["活動", "流程", "外包", "自動化", "製造", "營運", "研發", "眾包", "內容"],
  VALUE_PROPOSITION: ["價值主張", "全新", "新品類", "免費", "訂閱", "價值", "誘因", "體驗"],
  REVENUE_STREAMS: ["收費", "計價", "營收", "訂閱", "免費增值", "抽成", "授權金", "分潤", "定價"],
  CUSTOMER_SEGMENTS: ["客群", "顧客", "客戶", "利基", "大眾", "邊緣", "非顧客", "市場", "用戶"],
  CUSTOMER_RELATIONSHIPS: ["關係", "留存", "忠誠", "鎖入", "轉移成本", "會員", "社群", "黏著", "顧客"],
  CHANNELS: ["通路", "銷售", "電商", "實體", "網路", "行銷", "分銷", "直連", "店面"],
  KEY_PARTNERS: ["夥伴", "合作", "聯盟", "生態系", "第三方", "供應鏈", "通路商", "聯名", "合作夥伴"],
  COST_STRUCTURE: ["成本", "結構", "變動", "固定", "邊際", "規模", "效率", "閒置", "共享"]
};

/** Cap on pattern_refs per ideation direction (Task 3 design decision). */
const MAX_REFS_PER_DIRECTION = 5;

function gassmannSearchText(p: GassmannPattern): string {
  return `${p.name_zh} ${p.name_en} ${p.core_concept}`;
}

/**
 * Top gassmann55 cards for a block within the given dimension(s): keyword hits
 * (name_zh/name_en/core_concept) score the card; ties resolve by KB order
 * (deterministic). Cards with zero hits still surface when the dimension pool
 * is smaller than the cap, so every direction keeps ≥1 ref.
 */
function topPatternsForBlock(
  block: BLOCK_KEY,
  dimensions: DIMENSION[],
  kb: GassmannPattern[]
): GassmannPattern[] {
  const keywords = BLOCK_KEYWORDS[block];
  const candidates = kb.filter((p) => dimensions.includes(p.dimension));
  const scored = candidates
    .map((pattern, index) => ({
      pattern,
      index,
      score: keywords.filter((kw) => gassmannSearchText(pattern).includes(kw)).length
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, MAX_REFS_PER_DIRECTION).map((s) => s.pattern);
}

/** Real PAT ref with name_zh + representative companies alongside (brief Task 3). */
export interface PatternDetailRef {
  pat_id: string;
  name_zh: string;
  representative_companies: string[];
}

export interface IdeationDirection {
  angle: string;
  dimension: DIMENSION;
  pattern_refs: string[];
  pattern_details: PatternDetailRef[];
}

export interface IdeationResult {
  dimensions: DIMENSION[];
  ideation_directions: IdeationDirection[];
  canvas_hints: Record<BLOCK_KEY, string>;
}

function directionsForBlock(
  epicenterLabel: string,
  block: BLOCK_KEY,
  dimensions: DIMENSION[],
  kb: GassmannPattern[]
): IdeationDirection {
  const angle = `${epicenterLabel} × ${block}：${BLOCK_GUIDANCE[block]}`;
  const top = topPatternsForBlock(block, dimensions, kb);
  return {
    angle,
    dimension: dimensions[0],
    pattern_refs: top.map((p) => p.pat_id),
    pattern_details: top.map((p) => ({
      pat_id: p.pat_id,
      name_zh: p.name_zh,
      representative_companies: p.representative_companies
    }))
  };
}

/**
 * Generate ideation directions from an epicenter (Task 3). The epicenter maps
 * to its dimension(s) (Customer-driven→Who, Offer-driven→What,
 * Resource-driven→How, Finance-driven→Why, Multiple-epicenter-driven→all
 * four); each direction pairs the epicenter's perspective with a primary
 * canvas block and references real gassmann55 PAT ids from that dimension,
 * ranked by block-keyword relevance. canvas_hints covers all 9 blocks:
 * primary blocks get targeted guidance, the rest get a maintenance hint; any
 * caller constraints are surfaced in the hints.
 */
export function epicenterIdeation(epicenter: EPICENTER, constraints?: string[]): IdeationResult {
  const label = EPICENTER_LABELS[epicenter];
  const kb = loadGassmann55();
  const ideation_directions: IdeationDirection[] = [];

  if (epicenter === "Multiple-epicenter-driven") {
    // Cross-epicenter: one direction per base epicenter, blocks unioned.
    for (const base of Object.keys(EPICENTER_BLOCKS) as (keyof typeof EPICENTER_BLOCKS)[]) {
      for (const block of EPICENTER_BLOCKS[base]) {
        const d = directionsForBlock(
          `${label}｜${EPICENTER_LABELS[base]}`,
          block,
          EPICENTER_DIMENSIONS[base],
          kb
        );
        ideation_directions.push({ ...d, angle: `跨震央整合：${d.angle}` });
      }
    }
  } else {
    const dimensions = EPICENTER_DIMENSIONS[epicenter];
    for (const block of EPICENTER_BLOCKS[epicenter]) {
      ideation_directions.push(directionsForBlock(label, block, dimensions, kb));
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

  const resultDimensions: DIMENSION[] =
    epicenter === "Multiple-epicenter-driven"
      ? [...DIMENSIONS]
      : [...EPICENTER_DIMENSIONS[epicenter]];

  return { dimensions: resultDimensions, ideation_directions, canvas_hints };
}

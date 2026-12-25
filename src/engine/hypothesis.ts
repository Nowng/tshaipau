/**
 * engine/hypothesis.ts — bm_hypothesis_matrix + bm_storyboard_narrative
 * (Task 8 of the BM orchestrator plan, Skill 5「假說驅動驗證」/ 故事線).
 *
 * hypothesisMatrix: derives the riskiest assumptions from empty/thin canvas
 * blocks — empty VALUE_PROPOSITION → Desirability experiment (Landing Page
 * 預售測試點擊率), missing REVENUE_STREAMS support → Viability (A/B 定價測試
 * 驗證 ARPU), thin KEY_ACTIVITIES/KEY_PARTNERS/KEY_RESOURCES → Feasibility.
 * Always returns >= 3 entries (a standing baseline pool pads thin results),
 * so even a fully populated canvas yields experiments instead of crashing.
 *
 * storyboard: a per-perspective narrative template over populated blocks.
 * An unpopulated canvas still returns something sane — the narrative notes
 * the gaps (beats stay empty).
 */
import { BLOCK_KEYS, type BLOCK_KEY, type PERSPECTIVE } from "../schema/bm_schemas.js";
import type { Canvas } from "./session.js";

export type DesirabilityViability = "Desirability" | "Viability" | "Feasibility";

export interface RiskyAssumption {
  block_key: BLOCK_KEY;
  assumption: string;
  desirability_viability: DesirabilityViability;
  mvp_experiment: string;
}

export interface HypothesisMatrixResult {
  riskiest_assumptions: RiskyAssumption[];
  experiments: string[];
}

export interface StoryboardBeat {
  block_key: BLOCK_KEY;
  talking_point: string;
}

export interface StoryboardResult {
  narrative: string;
  beats: StoryboardBeat[];
}

/** Human-readable Chinese label per block key (for talking points/narratives). */
const BLOCK_LABELS: Record<BLOCK_KEY, string> = {
  CUSTOMER_SEGMENTS: "目標客群",
  VALUE_PROPOSITION: "價值主張",
  CHANNELS: "通路",
  CUSTOMER_RELATIONSHIPS: "顧客關係",
  REVENUE_STREAMS: "收益流",
  KEY_RESOURCES: "關鍵資源",
  KEY_ACTIVITIES: "關鍵活動",
  KEY_PARTNERS: "關鍵伙伴",
  COST_STRUCTURE: "成本結構"
};

/** "Thin" = fewer than 2 items — too little substance to rest an assumption on. */
const THIN_THRESHOLD = 2;

function items(canvas: Canvas, key: BLOCK_KEY): string[] {
  return canvas.blocks[key]?.map((item) => item.text) ?? [];
}

function isEmpty(canvas: Canvas, key: BLOCK_KEY): boolean {
  return items(canvas, key).length === 0;
}

function isThin(canvas: Canvas, key: BLOCK_KEY): boolean {
  return items(canvas, key).length < THIN_THRESHOLD;
}

/**
 * Standing assumption pool — one entry per DV category. Used to pad results
 * that fall below the 3-entry floor (e.g. a fully populated canvas) so the
 * matrix NEVER comes back empty.
 */
const BASELINE_POOL: RiskyAssumption[] = [
  {
    block_key: "VALUE_PROPOSITION",
    assumption: "目標顧客願意為【價值主張】付費的假設尚未驗證",
    desirability_viability: "Desirability",
    mvp_experiment: "Landing Page 預售測試點擊率"
  },
  {
    block_key: "REVENUE_STREAMS",
    assumption: "收益流能支撐可持續獲利的假設尚未驗證",
    desirability_viability: "Viability",
    mvp_experiment: "A/B 定價測試驗證 ARPU"
  },
  {
    block_key: "KEY_ACTIVITIES",
    assumption: "以現有資源執行【關鍵活動】的假設尚未驗證",
    desirability_viability: "Feasibility",
    mvp_experiment: "MVP 手動交付 5 個訂單驗證關鍵活動成本"
  }
];

/**
 * Derive riskiest assumptions + MVP experiments from the canvas. Rules fire
 * at most once each; results are padded from BASELINE_POOL to >= 3 entries.
 */
export function hypothesisMatrix(canvas: Canvas): HypothesisMatrixResult {
  const riskiest: RiskyAssumption[] = [];

  // Desirability: empty VALUE_PROPOSITION → the pinned landing-page experiment.
  if (isEmpty(canvas, "VALUE_PROPOSITION")) {
    riskiest.push({
      block_key: "VALUE_PROPOSITION",
      assumption: "目標顧客願意為【價值主張】付費的假設尚未驗證",
      desirability_viability: "Desirability",
      mvp_experiment: "Landing Page 預售測試點擊率"
    });
  }

  // Viability: missing REVENUE_STREAMS support (or an unvalidated value/channel
  // story on top of a thin revenue block) → the pinned A/B pricing experiment.
  const revenueUnsupported =
    isEmpty(canvas, "REVENUE_STREAMS") ||
    (isThin(canvas, "REVENUE_STREAMS") &&
      (isEmpty(canvas, "VALUE_PROPOSITION") || isEmpty(canvas, "CHANNELS")));
  if (revenueUnsupported) {
    riskiest.push({
      block_key: "REVENUE_STREAMS",
      assumption: "收益流能支撐可持續獲利的假設尚未驗證",
      desirability_viability: "Viability",
      mvp_experiment: "A/B 定價測試驗證 ARPU"
    });
  }

  // Desirability: empty CUSTOMER_SEGMENTS → nobody to sell to yet.
  if (isEmpty(canvas, "CUSTOMER_SEGMENTS")) {
    riskiest.push({
      block_key: "CUSTOMER_SEGMENTS",
      assumption: "目標客群的輪廓與痛點假設尚未驗證",
      desirability_viability: "Desirability",
      mvp_experiment: "10 場顧客訪談確認痛點與客群輪廓"
    });
  }

  // Feasibility: thin execution-side blocks.
  if (isThin(canvas, "KEY_ACTIVITIES")) {
    riskiest.push({
      block_key: "KEY_ACTIVITIES",
      assumption: "以現有資源執行【關鍵活動】的假設尚未驗證",
      desirability_viability: "Feasibility",
      mvp_experiment: "MVP 手動交付 5 個訂單驗證關鍵活動成本"
    });
  }
  if (isThin(canvas, "KEY_PARTNERS")) {
    riskiest.push({
      block_key: "KEY_PARTNERS",
      assumption: "關鍵伙伴願意配合的假設尚未驗證",
      desirability_viability: "Feasibility",
      mvp_experiment: "與 1 家關鍵候選伙伴簽試點合作備忘錄"
    });
  }
  if (isThin(canvas, "KEY_RESOURCES")) {
    riskiest.push({
      block_key: "KEY_RESOURCES",
      assumption: "關鍵資源足以支撐商業模式的假設尚未驗證",
      desirability_viability: "Feasibility",
      mvp_experiment: "以租用或外包替代自建驗證資源可行性"
    });
  }

  // Feasibility: empty CHANNELS → reachability unproven.
  if (isEmpty(canvas, "CHANNELS")) {
    riskiest.push({
      block_key: "CHANNELS",
      assumption: "顧客可被現有通路觸達的假設尚未驗證",
      desirability_viability: "Feasibility",
      mvp_experiment: "小預算試投 2 條通路量測觸達與 CAC"
    });
  }

  // Desirability: thin CUSTOMER_RELATIONSHIPS → retention unproven.
  if (isThin(canvas, "CUSTOMER_RELATIONSHIPS")) {
    riskiest.push({
      block_key: "CUSTOMER_RELATIONSHIPS",
      assumption: "顧客關係模式能維持回購的假設尚未驗證",
      desirability_viability: "Desirability",
      mvp_experiment: "回訪 5 位早期客戶驗證關係模式與回購意向"
    });
  }

  // Viability: empty COST_STRUCTURE → unit economics unknown.
  if (isEmpty(canvas, "COST_STRUCTURE")) {
    riskiest.push({
      block_key: "COST_STRUCTURE",
      assumption: "成本結構能支撐目標定價的假設尚未驗證",
      desirability_viability: "Viability",
      mvp_experiment: "以 3 個月實際帳單核算單位經濟"
    });
  }

  // Floor: pad from the standing pool until we have >= 3 entries (prefer
  // unused block keys so a full canvas still gets all three DV categories).
  for (const candidate of BASELINE_POOL) {
    if (riskiest.length >= 3) break;
    if (!riskiest.some((r) => r.block_key === candidate.block_key)) {
      riskiest.push(candidate);
    }
  }

  return {
    riskiest_assumptions: riskiest,
    experiments: riskiest.map((r) => r.mvp_experiment)
  };
}

/** Narrative order of all 9 blocks per perspective (Skill 5 storyboards). */
const PERSPECTIVE_ORDER: Record<PERSPECTIVE, BLOCK_KEY[]> = {
  Customer_Journey: [
    "CUSTOMER_SEGMENTS",
    "CHANNELS",
    "VALUE_PROPOSITION",
    "CUSTOMER_RELATIONSHIPS",
    "REVENUE_STREAMS",
    "KEY_RESOURCES",
    "KEY_ACTIVITIES",
    "KEY_PARTNERS",
    "COST_STRUCTURE"
  ],
  Investor_Pitch: [
    "VALUE_PROPOSITION",
    "REVENUE_STREAMS",
    "CUSTOMER_SEGMENTS",
    "KEY_RESOURCES",
    "KEY_ACTIVITIES",
    "KEY_PARTNERS",
    "CHANNELS",
    "CUSTOMER_RELATIONSHIPS",
    "COST_STRUCTURE"
  ],
  Internal_Alignment: [
    "KEY_ACTIVITIES",
    "KEY_RESOURCES",
    "KEY_PARTNERS",
    "COST_STRUCTURE",
    "CHANNELS",
    "CUSTOMER_RELATIONSHIPS",
    "CUSTOMER_SEGMENTS",
    "VALUE_PROPOSITION",
    "REVENUE_STREAMS"
  ]
};

const PERSPECTIVE_LABELS: Record<PERSPECTIVE, string> = {
  Customer_Journey: "顧客旅程",
  Investor_Pitch: "投資人簡報",
  Internal_Alignment: "內部對齊"
};

function talkingPoint(key: BLOCK_KEY, texts: string[]): string {
  const label = BLOCK_LABELS[key];
  const first = texts[0];
  const extra = texts.length > 1 ? ` 等 ${texts.length} 項` : "";
  return `${label}：${first}${extra}`;
}

/**
 * Build the per-perspective storyboard narrative over populated blocks.
 * Unpopulated canvas → beats stay empty and the narrative notes the gaps.
 */
export function storyboard(canvas: Canvas, perspective: PERSPECTIVE): StoryboardResult {
  const label = PERSPECTIVE_LABELS[perspective];
  const order = PERSPECTIVE_ORDER[perspective];
  const beats: StoryboardBeat[] = [];
  const gaps: BLOCK_KEY[] = [];

  for (const key of order) {
    const texts = items(canvas, key);
    if (texts.length === 0) {
      gaps.push(key);
      continue;
    }
    beats.push({ block_key: key, talking_point: talkingPoint(key, texts) });
  }

  let narrative: string;
  if (beats.length === 0) {
    narrative =
      `圖板尚未填入任何區塊，${label}敘事存在缺口：` +
      `${BLOCK_KEYS.join("、")}（全部 ${BLOCK_KEYS.length} 個區塊）尚待填補，` +
      `請先完成圖板再產出故事線。`;
  } else {
    narrative = `${label}敘事：${beats.map((b) => b.talking_point).join(" → ")}`;
    if (gaps.length > 0) {
      narrative += `；尚缺區塊：${gaps.join("、")}`;
    }
  }

  return { narrative, beats };
}

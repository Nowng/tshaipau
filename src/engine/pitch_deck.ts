/**
 * pitch_deck.ts — v1.2 Task 6: 10-slide zh-TW pitch deck outline generator.
 *
 * Bullets are sourced from the session canvas blocks (9-box framework) and,
 * when present, from the cached simulation params/result written by
 * bm_simulation_run or bm_multi_revenue_simulation (v1.2 Task 2 cache).
 * Financial-params priority (Q1 ratification): explicit call params →
 * session cache → percentage-only degradation template carrying the
 * bm_simulation_run hint. The server never emits binary files; the
 * pptx_export_ready_data block hands off to the agent-side pptx skill.
 */
import type { BLOCK_KEY, PitchDeckAudience } from "../schema/bm_schemas.js";
import type { SimulationRunResult } from "./monte_carlo.js";
import type { MultiRevenueResult } from "./revenue_streams.js";
import type { Canvas, SessionState } from "./session.js";

export interface FinancialEvidence {
  ltv_cac?: number;
  payback_months?: number;
  [k: string]: unknown;
}

export interface Slide {
  slide_number: number;
  title: string;
  key_bullets: string[];
  source_canvas_blocks?: BLOCK_KEY[];
  speaker_notes?: string;
  financial_evidence?: FinancialEvidence;
}

export interface PitchDeckResult {
  presentation_title: string;
  target_audience: PitchDeckAudience;
  slides: Slide[];
  pptx_export_ready_data: { recommended_template: string; total_slides: number };
}

export interface PitchDeckOptions {
  target_audience: PitchDeckAudience;
  ask_amount?: number;
  use_of_funds_breakdown?: Record<string, number>;
}

/** Q1 degradation hint, verbatim from the brief. */
const DEGRADE_HINT = "提示：建議先呼叫 bm_simulation_run 執行財務模擬以取得精確數值";
const PPTX_TEMPLATE = "zh-tw-pitch-standard";
const FALLBACK_TITLE = "未命名圖板";

// LTV/CAC health line for the slide-5 verdict; mirrors monte_carlo's
// engine-private LTV_CAC_HEALTHY (3.0), which is not exported.
const LTV_CAC_HEALTHY_THRESHOLD = 3;

const BLOCK_LABELS: Record<BLOCK_KEY, string> = {
  CUSTOMER_SEGMENTS: "目標客群",
  VALUE_PROPOSITION: "價值主張",
  CHANNELS: "通路",
  CUSTOMER_RELATIONSHIPS: "客戶關係",
  REVENUE_STREAMS: "收益流",
  KEY_RESOURCES: "關鍵資源",
  KEY_ACTIVITIES: "關鍵活動",
  KEY_PARTNERS: "關鍵合作夥伴",
  COST_STRUCTURE: "成本結構"
};

const AUDIENCE_META: Record<
  PitchDeckAudience,
  { label: string; titleSuffix: string; opener: string }
> = {
  VC_SEED: {
    label: "種子輪",
    titleSuffix: "種子輪募資簡報大綱",
    opener: "以種子輪創投視角呈現：聚焦問題規模、早期風險與報酬比，以及執行團隊的關鍵能力。"
  },
  VC_SERIES_A: {
    label: "Series A",
    titleSuffix: "Series A 募資簡報大綱",
    opener: "以 Series A 創投視角呈現：聚焦可擴展的單位經濟、市場領先地位與成長動能。"
  },
  ANGEL_INVESTOR: {
    label: "天使投資人",
    titleSuffix: "天使投資簡報大綱",
    opener: "以天使投資人視角呈現：聚焦痛點共鳴、產品直覺與快速驗證的里程碑。"
  },
  CORPORATE_BOARD: {
    label: "企業董事會",
    titleSuffix: "企業董事會簡報大綱",
    opener: "以企業董事會視角呈現：聚焦策略綜效、風險可控性與資源投入的報酬。"
  }
};

/** Fixed 10-slide structure (brief): Problem → The Ask. */
const SLIDE_SKELETONS: Array<{ title: string; source: BLOCK_KEY[]; notes: string }> = [
  {
    title: "問題與機會 (Problem)",
    source: ["CUSTOMER_SEGMENTS"],
    notes: "用具體場景帶出目標客群的痛點強度，避免抽象描述。"
  },
  {
    title: "解決方案 (Solution)",
    source: ["VALUE_PROPOSITION"],
    notes: "以價值主張逐條對應前一頁痛點，強調差異化。"
  },
  {
    title: "市場機會 (Market)",
    source: ["CUSTOMER_SEGMENTS", "CHANNELS"],
    notes: "說明市場規模與進入路徑，引用通路布局佐證可觸達性。"
  },
  {
    title: "商業模式 (Business Model)",
    source: ["REVENUE_STREAMS", "CHANNELS", "CUSTOMER_RELATIONSHIPS"],
    notes: "拆解收益流與客戶關係的飛輪；有模擬快取時以財務證據佐證。"
  },
  {
    title: "單位經濟 (Unit Economics)",
    source: ["REVENUE_STREAMS", "COST_STRUCTURE"],
    notes: "LTV/CAC 與回收期的健康度是本頁核心；無快取時先給定性敘述。"
  },
  {
    title: "財務預測 (Financials)",
    source: ["COST_STRUCTURE", "KEY_RESOURCES"],
    notes: "成本結構與關鍵資源支撐財務假設；引用快取模擬之現金水位。"
  },
  {
    title: "市場證據 (Traction)",
    source: ["CUSTOMER_RELATIONSHIPS", "CHANNELS"],
    notes: "以既有客戶關係與通路成果證明執行力。"
  },
  {
    title: "競爭格局 (Competition)",
    source: ["KEY_PARTNERS", "VALUE_PROPOSITION"],
    notes: "用關鍵合作夥伴與價值主張定位護城河。"
  },
  {
    title: "團隊 (Team)",
    source: ["KEY_RESOURCES", "KEY_PARTNERS"],
    notes: "關鍵資源與夥伴網絡背書團隊執行力。"
  },
  {
    title: "資金需求 (The Ask)",
    source: [],
    notes: "以募資金額與用途拆解收束，並引用快取模擬之 Runway 數據佐證募資急迫性。"
  }
];

/** Known use-of-funds keys get zh-TW labels; unknown keys pass through raw. */
const FUND_LABELS: Record<string, string> = {
  R_and_D: "研發",
  Marketing: "市場推廣",
  OPEX: "營運",
  Operations: "營運",
  Sales: "業務拓展",
  "G&A": "行政"
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Canvas-sourced bullets for one slide: up to 2 items per source block. */
function blockBullets(canvas: Canvas | null, sources: BLOCK_KEY[]): string[] {
  const bullets: string[] = [];
  for (const key of sources) {
    const items = canvas?.blocks[key] ?? [];
    if (items.length === 0) {
      bullets.push(`（${BLOCK_LABELS[key]}尚待填寫）`);
    } else {
      for (const item of items.slice(0, 2)) {
        bullets.push(`${BLOCK_LABELS[key]}：${item.text}`);
      }
    }
  }
  return bullets;
}

/**
 * Financial evidence from a cached result. The union cache accepts both
 * simulation variants: single-run results expose unit_economics,
 * multi-revenue results expose blended_metrics. The `in` guard narrows
 * safely because SimulationRunResult never declares blended_metrics.
 */
function extractEvidence(
  result: SimulationRunResult | MultiRevenueResult
): FinancialEvidence | undefined {
  if ("blended_metrics" in result) {
    const ratio = result.blended_metrics.overall_ltv_cac_ratio;
    return ratio !== null ? { ltv_cac: round1(ratio) } : undefined;
  }
  const evidence: FinancialEvidence = {};
  const ltvCac = result.unit_economics.ltv_cac_ratio;
  const payback = result.unit_economics.payback_months;
  if (ltvCac !== null) evidence.ltv_cac = round1(ltvCac);
  if (payback !== null) evidence.payback_months = round1(payback);
  return Object.keys(evidence).length > 0 ? evidence : undefined;
}

/** Runway narrative from the cached recommended_fundraising_month, if any. */
function runwayBullets(result: SimulationRunResult | MultiRevenueResult): string[] {
  const m = result.recommended_fundraising_month;
  if (m === null) return [];
  return [`快取財務模擬顯示安全 Runway 約 ${m} 個月，建議於第 ${m} 個月前啟動募資。`];
}

function formatAskAmount(amount: number): string {
  if (amount >= 10_000) {
    return `${(amount / 10_000).toLocaleString("en-US")} 萬`;
  }
  return `${amount.toLocaleString("en-US")} 元`;
}

function useOfFundsBullets(breakdown: Record<string, number>): string[] {
  return Object.entries(breakdown).map(([key, v]) => {
    const label = FUND_LABELS[key] ?? key;
    // Fractions ≤ 1 render as percentages; larger values are absolute NT$.
    if (v <= 1) {
      return `${Math.round(v * 100)}% 用於 ${label}`;
    }
    return `${v.toLocaleString("en-US")} 元用於 ${label}`;
  });
}

/**
 * Generate the 10-slide zh-TW pitch deck outline for a session. The tool
 * layer guards missing/expired/canvas-less sessions with 4003; this engine
 * stays total so direct callers never throw (a null canvas degrades to
 * placeholder bullets and the fallback presentation title).
 */
export function generatePitchDeck(
  session: SessionState,
  opts: PitchDeckOptions
): PitchDeckResult {
  const canvas = session.canvas;
  const meta = AUDIENCE_META[opts.target_audience];
  const cachedResult = session.last_simulation_result;
  const hasCache =
    session.last_simulation_params !== undefined && cachedResult !== undefined;
  const evidence = hasCache ? extractEvidence(cachedResult!) : undefined;

  const title = canvas?.metadata.title ?? FALLBACK_TITLE;
  const slides: Slide[] = SLIDE_SKELETONS.map((sk, idx) => {
    const n = idx + 1;
    const bullets: string[] = [];
    if (n === 1) bullets.push(meta.opener);
    bullets.push(...blockBullets(canvas, sk.source));

    let financial_evidence: FinancialEvidence | undefined;
    if (hasCache) {
      if (n === 4) {
        financial_evidence = evidence;
      } else if (n === 5) {
        if (evidence?.ltv_cac !== undefined) {
          bullets.push(
            `快取模擬 LTV/CAC ＝ ${evidence.ltv_cac}，${
              evidence.ltv_cac >= LTV_CAC_HEALTHY_THRESHOLD
                ? "達規模化健康線"
                : "尚待優化"
            }。`
          );
        }
        if (evidence?.payback_months !== undefined) {
          bullets.push(`快取模擬投資回收期約 ${evidence.payback_months} 個月。`);
        }
      } else if (n === 6) {
        const m = cachedResult!.recommended_fundraising_month;
        if (m !== null) {
          bullets.push(`快取模擬建議募資時點：第 ${m} 個月（現金水位預警線）。`);
        }
      }
    } else if (n === 4) {
      bullets.push(`商業模式財務數據待補——${DEGRADE_HINT}`);
    } else if (n === 5) {
      bullets.push(`單位經濟指標待補——${DEGRADE_HINT}`);
    } else if (n === 6) {
      bullets.push(`財務預測數字待補——${DEGRADE_HINT}`);
    }

    if (n === 10) {
      if (opts.ask_amount !== undefined) {
        bullets.push(`本輪募資目標：${formatAskAmount(opts.ask_amount)}。`);
      } else {
        bullets.push("募資金額待補——請提供 ask_amount 參數以生成具體募資敘事。");
      }
      if (opts.use_of_funds_breakdown !== undefined) {
        bullets.push(...useOfFundsBullets(opts.use_of_funds_breakdown));
      } else {
        bullets.push("資金用途拆解待補——請提供 use_of_funds_breakdown 參數。");
      }
      if (hasCache) {
        bullets.push(...runwayBullets(cachedResult!));
      }
    }

    const slide: Slide = {
      slide_number: n,
      title: sk.title,
      key_bullets: bullets
    };
    if (sk.source.length > 0) {
      slide.source_canvas_blocks = [...sk.source];
    }
    slide.speaker_notes = n === 1 ? `面向${meta.label}：${sk.notes}` : sk.notes;
    if (financial_evidence !== undefined) {
      slide.financial_evidence = financial_evidence;
    }
    return slide;
  });

  return {
    presentation_title: `${title} — ${meta.titleSuffix}`,
    target_audience: opts.target_audience,
    slides,
    pptx_export_ready_data: {
      recommended_template: PPTX_TEMPLATE,
      total_slides: slides.length
    }
  };
}

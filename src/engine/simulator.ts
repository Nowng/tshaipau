/**
 * engine/simulator.ts — bm_financial_simulator unit economics per 財務機制 §二:
 *   LTV = ARPU × GrossMargin% / churn
 *   Payback(months) = CAC / (ARPU × GrossMargin%)
 * Benchmarks: LTV/CAC ≥ 3.0 healthy, < 1.0 unhealthy, between → caution;
 * payback < 12 months is required for HEALTHY. The tool schema carries no
 * gross-margin input, so GM = 1.0 is assumed and documented in notes.
 */
import type { PRICING_MODEL } from "../schema/bm_schemas.js";

export interface SimulatorInput {
  pricing_model: PRICING_MODEL;
  estimated_cac?: number;
  estimated_arpu?: number;
  monthly_churn_rate?: number;
  /** v1.7 (bm-req-nrr): monthly net revenue expansion rate (upsell/cross-sell);
   *  engine default 0（重現 1.6.1 行為）；schema 限 0..1。 */
  monthly_expansion_rate?: number;
  /** v1.7 (bm-req-nrr): monthly revenue contraction rate (downgrade/seats lost);
   *  engine default 0；schema 限 0..1。 */
  monthly_contraction_rate?: number;
  fixed_costs_monthly?: number;
}

export type FinancialVerdict = "HEALTHY" | "CAUTION" | "UNHEALTHY" | "INSUFFICIENT_DATA";

export interface SimulatorResult {
  ltv: number | null;
  ltv_cac_ratio: number | null;
  payback_months: number | null;
  verdict: FinancialVerdict;
  /** v1.7 (bm-req-nrr): 淨收入留存率 %。financialSimulator 無月份視野 →
   *  window 固定 12（月度口徑）。僅 INSUFFICIENT_DATA 時為 null。 */
  nrr_pct: number | null;
  notes: string[];
}

/** No gross-margin input exists in the schema; §二 formula falls back to 100%. */
const GROSS_MARGIN_ASSUMPTION = 1.0;
const LTV_CAC_HEALTHY_THRESHOLD = 3.0;
const LTV_CAC_UNHEALTHY_THRESHOLD = 1.0;
const PAYBACK_HEALTHY_MONTHS = 12;
/** v1.7 (bm-req-nrr): NRR 健康帶 — 財務機制 §二.4：110–120% 為健康帶；
 *  verdict 下緣 < 110% 不健康。 */
export const NRR_HEALTHY_PCT = 110;
/** 健康帶上緣（文件用；verdict 邏輯只用下緣）。 */
export const NRR_HEALTHY_BAND_TOP_PCT = 120;

/** v1.7 (bm-req-nrr): 共用 NRR 公式 — bm_financial_simulator 與
 *  bm_simulation_run 兩個掛載點的唯一真相來源（防漂移，財務機制 §二.4）：
 *    nrr = max(0, 1 + expansion − contraction − churn)^window × 100
 *  window = 複利月數；12 = 月度口徑（runSimulation 傳 min(12, months)）。
 *  v1.8 (bm-req-nrr 修訂 M1)：base < 0 clamp 至 0 — 病理輸入（如 churn=1 且
 *  contr=1）不再因偶數 window 產生 +100% 假正向留存；base ≥ 0 時與 v1.7 恆等。 */
export function computeNrrPct(
  churn: number,
  expansion = 0,
  contraction = 0,
  window = 12
): number {
  const base = Math.max(0, 1 + expansion - contraction - churn);
  return Math.pow(base, window) * 100;
}

/** v1.7: 共用 NRR note 文字（健康帶 + 預設費率文件化）。 */
function nrrNote(nrr: number, expansion: number, contraction: number): string {
  const rates =
    expansion === 0 && contraction === 0
      ? "exp/contr 預設 0"
      : `exp = ${expansion}、contr = ${contraction}`;
  return `NRR（月度）= (1 + exp − contr − churn)^12 × 100 = ${nrr.toFixed(2)}%；健康帶 ${NRR_HEALTHY_PCT}–${NRR_HEALTHY_BAND_TOP_PCT}%（verdict 下緣 ≥ ${NRR_HEALTHY_PCT}%，財務機制 §二.4）；${rates}。`;
}

export function financialSimulator(input: SimulatorInput): SimulatorResult {
  const {
    estimated_cac: cac,
    estimated_arpu: arpu,
    monthly_churn_rate: churn,
    monthly_expansion_rate: expansion = 0,
    monthly_contraction_rate: contraction = 0
  } = input;
  const notes: string[] = [
    "未提供毛利率輸入，假設 GrossMargin% = 1.0（100%）計算 LTV 與 payback。"
  ];

  if (cac === undefined || arpu === undefined || churn === undefined) {
    const missing: string[] = [];
    if (cac === undefined) missing.push("estimated_cac");
    if (arpu === undefined) missing.push("estimated_arpu");
    if (churn === undefined) missing.push("monthly_churn_rate");
    notes.push(`缺少 ${missing.join("、")}，無法計算單位經濟指標（INSUFFICIENT_DATA）。`);
    return { ltv: null, ltv_cac_ratio: null, payback_months: null, verdict: "INSUFFICIENT_DATA", nrr_pct: null, notes };
  }

  const gm = GROSS_MARGIN_ASSUMPTION;
  const paybackMonths = cac / (arpu * gm);
  notes.push(`CAC 回本期 = CAC / (ARPU × GrossMargin%) = ${paybackMonths.toFixed(2)} 個月（健康標準 < ${PAYBACK_HEALTHY_MONTHS} 個月）。`);

  if (churn === 0) {
    // LTV with zero churn diverges; guard against Infinity poisoning downstream math.
    notes.push("無限留存需驗證");
    // v1.7: NRR 在 churn = 0 時仍有定義（exp/contr 承接成長）。
    const nrrZero = computeNrrPct(0, expansion, contraction);
    notes.push(nrrNote(nrrZero, expansion, contraction));
    return {
      ltv: Infinity,
      ltv_cac_ratio: Infinity,
      payback_months: paybackMonths,
      verdict: "CAUTION",
      nrr_pct: nrrZero,
      notes
    };
  }

  const ltv = (arpu * gm) / churn;
  const ratio = ltv / cac;
  notes.push(
    `LTV = ARPU × GrossMargin% / churn = ${ltv.toFixed(2)}；LTV/CAC = ${ratio.toFixed(2)}（健康標準 ≥ ${LTV_CAC_HEALTHY_THRESHOLD}，不健康 < ${LTV_CAC_UNHEALTHY_THRESHOLD}）。`
  );
  // v1.7 (bm-req-nrr): NRR 與單位經濟一併輸出；verdict 邏輯不變（NRR 不翻轉
  // HEALTHY/CAUTION/UNHEALTHY — 由測試釘住）。
  const nrr = computeNrrPct(churn, expansion, contraction);
  notes.push(nrrNote(nrr, expansion, contraction));

  let verdict: FinancialVerdict;
  if (ratio < LTV_CAC_UNHEALTHY_THRESHOLD) {
    verdict = "UNHEALTHY";
  } else if (ratio >= LTV_CAC_HEALTHY_THRESHOLD) {
    verdict = "HEALTHY";
  } else {
    verdict = "CAUTION";
  }

  if (verdict === "HEALTHY" && paybackMonths >= PAYBACK_HEALTHY_MONTHS) {
    verdict = "CAUTION";
    notes.push(
      `回本期 ${paybackMonths.toFixed(2)} 個月 ≥ ${PAYBACK_HEALTHY_MONTHS} 個月健康標準，雖 LTV/CAC 達標仍降級為 CAUTION。`
    );
  }

  return { ltv, ltv_cac_ratio: ratio, payback_months: paybackMonths, verdict, nrr_pct: nrr, notes };
}
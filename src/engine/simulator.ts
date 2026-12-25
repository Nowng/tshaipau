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
  fixed_costs_monthly?: number;
}

export type FinancialVerdict = "HEALTHY" | "CAUTION" | "UNHEALTHY" | "INSUFFICIENT_DATA";

export interface SimulatorResult {
  ltv: number | null;
  ltv_cac_ratio: number | null;
  payback_months: number | null;
  verdict: FinancialVerdict;
  notes: string[];
}

/** No gross-margin input exists in the schema; §二 formula falls back to 100%. */
const GROSS_MARGIN_ASSUMPTION = 1.0;
const LTV_CAC_HEALTHY_THRESHOLD = 3.0;
const LTV_CAC_UNHEALTHY_THRESHOLD = 1.0;
const PAYBACK_HEALTHY_MONTHS = 12;

export function financialSimulator(input: SimulatorInput): SimulatorResult {
  const { estimated_cac: cac, estimated_arpu: arpu, monthly_churn_rate: churn } = input;
  const notes: string[] = [
    "未提供毛利率輸入，假設 GrossMargin% = 1.0（100%）計算 LTV 與 payback。"
  ];

  if (cac === undefined || arpu === undefined || churn === undefined) {
    const missing: string[] = [];
    if (cac === undefined) missing.push("estimated_cac");
    if (arpu === undefined) missing.push("estimated_arpu");
    if (churn === undefined) missing.push("monthly_churn_rate");
    notes.push(`缺少 ${missing.join("、")}，無法計算單位經濟指標（INSUFFICIENT_DATA）。`);
    return { ltv: null, ltv_cac_ratio: null, payback_months: null, verdict: "INSUFFICIENT_DATA", notes };
  }

  const gm = GROSS_MARGIN_ASSUMPTION;
  const paybackMonths = cac / (arpu * gm);
  notes.push(`CAC 回本期 = CAC / (ARPU × GrossMargin%) = ${paybackMonths.toFixed(2)} 個月（健康標準 < ${PAYBACK_HEALTHY_MONTHS} 個月）。`);

  if (churn === 0) {
    // LTV with zero churn diverges; guard against Infinity poisoning downstream math.
    notes.push("無限留存需驗證");
    return {
      ltv: Infinity,
      ltv_cac_ratio: Infinity,
      payback_months: paybackMonths,
      verdict: "CAUTION",
      notes
    };
  }

  const ltv = (arpu * gm) / churn;
  const ratio = ltv / cac;
  notes.push(
    `LTV = ARPU × GrossMargin% / churn = ${ltv.toFixed(2)}；LTV/CAC = ${ratio.toFixed(2)}（健康標準 ≥ ${LTV_CAC_HEALTHY_THRESHOLD}，不健康 < ${LTV_CAC_UNHEALTHY_THRESHOLD}）。`
  );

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

  return { ltv, ltv_cac_ratio: ratio, payback_months: paybackMonths, verdict, notes };
}
/**
 * engine/composite_stress.ts — bm_composite_stress_test (v1.2 Task 4).
 *
 * Applies 2–4 external scenarios simultaneously ("compound strike") to the
 * current baseline and reports:
 *   - a deterministic combined-impact summary (ARPU reduction %, COGS
 *     increase %, churn multiplier, OpEx increase %) derived from a
 *     coefficient table that mirrors the shock templates in engine/stress.ts
 *     (block_key / min_severity / scale) so composite stacking stays
 *     consistent with the single-scenario tool;
 *   - the correlation multiplier (default 1.2) applied whenever ≥2 scenario
 *     entries hit the same financial metric (cascade impact);
 *   - a 0–100 composite vulnerability score and level
 *     (LOW / ELEVATED / HIGH / CRITICAL);
 *   - zh-TW recommendations: with a complete financial baseline the engine
 *     runs runSimulation with the stressed parameters and cites the concrete
 *     fundraising-waterline month (Task 1 semantics); without one it degrades
 *     to qualitative % impact statements plus a hint to call
 *     bm_simulation_run first (Q1 ratified three-tier financial-param
 *     priority — session lookup itself lives in handlers/tools.ts).
 *
 * Pure and deterministic: same inputs always produce the same outputs.
 */
import { BLOCK_KEYS, type BLOCK_KEY, type SCENARIO_TYPE } from "../schema/bm_schemas.js";
import { runSimulation, type SimulationRunParams } from "./monte_carlo.js";

export type VulnerabilityLevel = "LOW" | "ELEVATED" | "HIGH" | "CRITICAL";

/** The five financial baseline fields (Q1 ratified; all optional at the tool
 *  boundary, but the quantitative tier requires all five to be finite). */
export interface CompositeFinancialBaseline {
  starting_cash: number;
  fixed_opex_monthly: number;
  cac: number;
  arpu: number;
  monthly_churn_rate: number;
}

export interface CompositeStressScenario {
  scenario_type: SCENARIO_TYPE;
  severity: number;
}

export interface CompositeStressInput {
  scenarios: CompositeStressScenario[];
  /** Cascade multiplier applied when ≥2 scenarios hit the same metric. */
  correlation_multiplier?: number;
  financial?: Partial<CompositeFinancialBaseline>;
}

export interface CombinedImpactSummary {
  /** 0–100: stressed ARPU reduction percentage (capped). */
  arpu_reduction_pct: number;
  /** 0+: stressed COGS increase percentage. */
  cogs_increase_pct: number;
  /** ≥1: stressed monthly churn multiplier (capped at 5). */
  churn_multiplier: number;
  /** 0+: stressed OpEx increase percentage (COGS and OpEx shocks stack). */
  opex_increase_pct: number;
}

export interface CompositeStressResult {
  composite_vulnerability_score: number;
  vulnerability_level: VulnerabilityLevel;
  combined_impact_summary: CombinedImpactSummary;
  impacted_blocks: BLOCK_KEY[];
  recommendations: string[];
}

const DEFAULT_CORRELATION_MULTIPLIER = 1.2;
const CHURN_MULTIPLIER_CAP = 5;
const CHURN_RATE_CAP = 0.99;
const DEGRADED_HINT =
  "提示：建議先呼叫 bm_simulation_run 執行財務模擬以取得精確數值";

type Metric = "arpu" | "cogs" | "opex" | "churn";
const METRICS: Metric[] = ["arpu", "cogs", "opex", "churn"];

/** Maps each BM block to the financial metric its shock feeds. */
const BLOCK_METRIC: Record<BLOCK_KEY, Metric> = {
  REVENUE_STREAMS: "arpu",
  VALUE_PROPOSITION: "arpu",
  CHANNELS: "arpu",
  CUSTOMER_RELATIONSHIPS: "churn",
  CUSTOMER_SEGMENTS: "churn",
  COST_STRUCTURE: "cogs",
  KEY_PARTNERS: "opex",
  KEY_ACTIVITIES: "opex",
  KEY_RESOURCES: "opex"
};

/**
 * Coefficient table mirroring the shock templates in engine/stress.ts
 * (block_key / min_severity / scale). Duplicated intentionally: stress.ts
 * keeps its templates private for narrative rendering, and the composite
 * stacking must stay numerically consistent with the single-scenario tool.
 */
const SCENARIO_COEFFICIENTS: Record<
  SCENARIO_TYPE,
  Array<{ block: BLOCK_KEY; min_severity: number; scale: number }>
> = {
  COMPETITOR_PRICE_WAR: [
    { block: "REVENUE_STREAMS", min_severity: 1, scale: 15 },
    { block: "CUSTOMER_RELATIONSHIPS", min_severity: 2, scale: 12 },
    { block: "CUSTOMER_SEGMENTS", min_severity: 4, scale: 10 }
  ],
  SUPPLY_CHAIN_SHOCK: [
    { block: "COST_STRUCTURE", min_severity: 1, scale: 20 },
    { block: "KEY_PARTNERS", min_severity: 2, scale: 12 },
    { block: "REVENUE_STREAMS", min_severity: 4, scale: 8 }
  ],
  CUSTOMER_CHURN_SPIKE: [
    { block: "CUSTOMER_RELATIONSHIPS", min_severity: 1, scale: 15 },
    { block: "CUSTOMER_SEGMENTS", min_severity: 2, scale: 12 },
    { block: "REVENUE_STREAMS", min_severity: 4, scale: 15 }
  ],
  REGULATORY_RESTRICTION: [
    { block: "KEY_ACTIVITIES", min_severity: 1, scale: 15 },
    { block: "COST_STRUCTURE", min_severity: 2, scale: 12 },
    { block: "CUSTOMER_RELATIONSHIPS", min_severity: 4, scale: 10 }
  ],
  FREE_SUBSTITUTE_LAUNCH: [
    { block: "VALUE_PROPOSITION", min_severity: 1, scale: 18 },
    { block: "REVENUE_STREAMS", min_severity: 2, scale: 12 },
    { block: "KEY_RESOURCES", min_severity: 4, scale: 15 }
  ],
  DECOUPLING_BREACH: [
    { block: "VALUE_PROPOSITION", min_severity: 1, scale: 15 },
    { block: "CHANNELS", min_severity: 2, scale: 12 },
    { block: "KEY_PARTNERS", min_severity: 4, scale: 10 }
  ]
};

const round1 = (x: number): number => Math.round(x * 10) / 10;
const round2 = (x: number): number => Math.round(x * 100) / 100;

/** Level boundaries per the design: <40 LOW, <70 ELEVATED, <90 HIGH, else CRITICAL. */
export function vulnerabilityLevel(score: number): VulnerabilityLevel {
  if (score < 40) return "LOW";
  if (score < 70) return "ELEVATED";
  if (score < 90) return "HIGH";
  return "CRITICAL";
}

function hasCompleteBaseline(
  financial: Partial<CompositeFinancialBaseline> | undefined
): financial is CompositeFinancialBaseline {
  if (financial === undefined) return false;
  return [
    financial.starting_cash,
    financial.fixed_opex_monthly,
    financial.cac,
    financial.arpu,
    financial.monthly_churn_rate
  ].every((value) => typeof value === "number" && Number.isFinite(value));
}

/**
 * Maps a combined-impact summary onto runSimulation parameters: ARPU scaled
 * by the reduction (floored so revenue never vanishes), churn scaled by the
 * multiplier (capped below 1), and OpEx absorbing both the OpEx and COGS
 * shocks. CAC and starting cash are unchanged.
 */
export function stressedFinancialParams(
  baseline: CompositeFinancialBaseline,
  summary: CombinedImpactSummary
): SimulationRunParams {
  const arpuFactor = Math.max(1 - summary.arpu_reduction_pct / 100, 0.01);
  return {
    cac: baseline.cac,
    arpu: baseline.arpu * arpuFactor,
    monthly_churn_rate: Math.min(
      baseline.monthly_churn_rate * summary.churn_multiplier,
      CHURN_RATE_CAP
    ),
    fixed_opex_monthly:
      baseline.fixed_opex_monthly *
      (1 + (summary.opex_increase_pct + summary.cogs_increase_pct) / 100),
    starting_cash: baseline.starting_cash
  };
}

export function compositeStress(input: CompositeStressInput): CompositeStressResult {
  const multiplier = input.correlation_multiplier ?? DEFAULT_CORRELATION_MULTIPLIER;

  // Aggregate raw points per metric and count how many DISTINCT scenarios
  // touch each metric — the correlation trigger is ≥2 scenarios hitting the
  // same metric (one scenario firing multiple coefficient templates does
  // NOT count as multiple hits).
  const points: Record<Metric, number> = { arpu: 0, cogs: 0, opex: 0, churn: 0 };
  const scenarioHits: Record<Metric, number> = { arpu: 0, cogs: 0, opex: 0, churn: 0 };
  const firedBlocks = new Set<BLOCK_KEY>();
  for (const scenario of input.scenarios) {
    const touched = new Set<Metric>();
    for (const template of SCENARIO_COEFFICIENTS[scenario.scenario_type]) {
      if (scenario.severity < template.min_severity) continue;
      const metric = BLOCK_METRIC[template.block];
      points[metric] += template.scale * scenario.severity;
      touched.add(metric);
      firedBlocks.add(template.block);
    }
    for (const metric of touched) {
      scenarioHits[metric] += 1;
    }
  }
  const effective: Record<Metric, number> = { arpu: 0, cogs: 0, opex: 0, churn: 0 };
  for (const metric of METRICS) {
    effective[metric] =
      scenarioHits[metric] >= 2 ? points[metric] * multiplier : points[metric];
  }

  const summary: CombinedImpactSummary = {
    arpu_reduction_pct: Math.min(100, round1(effective.arpu)),
    cogs_increase_pct: round1(effective.cogs),
    // Multiplier form: 1 + points/100, capped at 5×; exactly 1 when churn is
    // not impacted (avoids float noise like 1.0000000000000002).
    churn_multiplier:
      effective.churn <= 0
        ? 1
        : Math.min(CHURN_MULTIPLIER_CAP, round2(1 + effective.churn / 100)),
    opex_increase_pct: round1(effective.opex)
  };

  // Weighted score on integer arithmetic (weights ×100) so the pinned test
  // values are exact: arpu 0.30, cogs 0.20, opex 0.15, churn 0.35. The
  // arpu/cogs/opex percentages are capped at 100 for scoring only; the
  // summary above keeps the raw composite values.
  const arpuComponent = 30 * Math.min(summary.arpu_reduction_pct, 100);
  const cogsComponent = 20 * Math.min(summary.cogs_increase_pct, 100);
  const opexComponent = 15 * Math.min(summary.opex_increase_pct, 100);
  const churnComponent = 35 *
    Math.min(Math.max((summary.churn_multiplier - 1) * 100, 0), 100);
  const score = Math.min(
    100,
    Math.max(
      0,
      Math.round((arpuComponent + cogsComponent + opexComponent + churnComponent) / 100)
    )
  );

  const impactedBlocks = BLOCK_KEYS.filter((block) => firedBlocks.has(block));
  const recommendations = hasCompleteBaseline(input.financial)
    ? quantitativeRecommendations(input.financial, summary)
    : degradedRecommendations(summary);

  return {
    composite_vulnerability_score: score,
    vulnerability_level: vulnerabilityLevel(score),
    combined_impact_summary: summary,
    impacted_blocks: impactedBlocks,
    recommendations
  };
}

/** Quantitative tier: run the stressed simulation and cite the concrete
 *  fundraising-waterline month (Task 1 default semantics), comparing against
 *  the unstressed baseline when it breaches earlier. */
function quantitativeRecommendations(
  baseline: CompositeFinancialBaseline,
  summary: CombinedImpactSummary
): string[] {
  const stressed = runSimulation(stressedFinancialParams(baseline, summary));
  const stressedMonth =
    stressed.recommended_fundraising_month ?? stressed.first_negative_month;
  const baselineSim = runSimulation({
    cac: baseline.cac,
    arpu: baseline.arpu,
    monthly_churn_rate: baseline.monthly_churn_rate,
    fixed_opex_monthly: baseline.fixed_opex_monthly,
    starting_cash: baseline.starting_cash
  });
  const baselineMonth =
    baselineSim.recommended_fundraising_month ?? baselineSim.first_negative_month;

  const recommendations: string[] = [];
  if (stressedMonth !== null) {
    if (baselineMonth !== null && stressedMonth < baselineMonth) {
      recommendations.push(
        `壓力複合情境下預計現金最晚於第 ${stressedMonth} 個月跌破融資預警水位（基準情境為第 ${baselineMonth} 個月），建議提前啟動融資並同步控管成本與流失。`
      );
    } else {
      recommendations.push(
        `壓力複合情境下預計現金最晚於第 ${stressedMonth} 個月跌破融資預警水位，建議提前啟動融資並同步控管成本與流失。`
      );
    }
  } else {
    recommendations.push(
      "36 個月模擬期間內現金未跌破融資預警水位，惟複合衝擊下建議持續監控現金水位與獲客經濟。"
    );
  }
  if (summary.arpu_reduction_pct > 0) {
    recommendations.push(
      `【收益流 REVENUE_STREAMS】ARPU 受壓約 ${summary.arpu_reduction_pct}%，建議避免跟進價格戰、強化差異化並攪截價格敏感客群轉換。`
    );
  }
  if (summary.churn_multiplier > 1) {
    recommendations.push(
      `針對【顧客關係 CUSTOMER_RELATIONSHIPS】導入契約鎖入機制，緩衝 ${summary.churn_multiplier} 倍流失率衝擊。`
    );
  }
  if (summary.cogs_increase_pct > 0) {
    recommendations.push(
      `【成本結構 COST_STRUCTURE】COGS 上升約 ${summary.cogs_increase_pct}%，建議關鍵物料多源化並重議供應商合約。`
    );
  }
  if (summary.opex_increase_pct > 0) {
    recommendations.push(
      `【關鍵活動與夥伴 KEY_ACTIVITIES／KEY_PARTNERS】OpEx 上升約 ${summary.opex_increase_pct}%，建議外包非核心活動並收取前置開辦費。`
    );
  }
  return recommendations;
}

/** Degraded tier: qualitative % impact statements plus the simulation hint. */
function degradedRecommendations(summary: CombinedImpactSummary): string[] {
  const recommendations: string[] = [];
  if (summary.arpu_reduction_pct > 0) {
    recommendations.push(
      `複合情境下 ARPU 預估下降約 ${summary.arpu_reduction_pct}%，建議優先鞏固收益流與定價權。`
    );
  }
  if (summary.churn_multiplier > 1) {
    recommendations.push(
      `複合情境下月度流失率預估放大至平時的 ${summary.churn_multiplier} 倍，建議建立流失預警與契約鎖入機制。`
    );
  }
  if (summary.cogs_increase_pct > 0) {
    recommendations.push(
      `複合情境下 COGS 預估上升約 ${summary.cogs_increase_pct}%，建議關鍵物料多源化以緩衝成本衝擊。`
    );
  }
  if (summary.opex_increase_pct > 0) {
    recommendations.push(
      `複合情境下 OpEx 預估上升約 ${summary.opex_increase_pct}%，建議外包非核心活動並延後資本支出。`
    );
  }
  recommendations.push(DEGRADED_HINT);
  return recommendations;
}

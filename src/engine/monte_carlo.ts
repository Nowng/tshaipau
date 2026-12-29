/**
 * engine/monte_carlo.ts — Task 7: simulation trio engine (Skill 4).
 *
 *   runSimulation       — deterministic monthly rolling projection (default 36)
 *   sensitivityAnalysis — seeded Monte Carlo over CAC/churn ranges
 *   cashPercentiles     — v1.8 (bm-req-cash-percentiles): seeded Monte Carlo
 *                         over per-parameter ranges → monthly cash percentiles
 *   feedbackLoop        — canvas diagnostics A/B/C against healthy thresholds
 *
 * Documented acquisition assumptions (plan Task 7, amended Task 9b): the
 * projection seeds a launch cohort of floor(starting_cash × LAUNCH_CASH_RATIO /
 * cac) active customers (LAUNCH_CASH_RATIO = 0.3 — ratified Task 9b decision
 * (B): 30% of starting cash funds launch acquisition and is deducted from
 * cash), or the caller-provided initial_customers seed when present; each
 * month acquires "active/12" new customers: new(t) = floor(active(t−1) / 12).
 * The acquisition rule is linear in the active base (absent churn that
 * compounds ≈ ×(1 + 1/12) per month). Churn removes floor(active(t−1) × churn)
 * customers. MRR = active × arpu + active(t−1) × arpu × (exp − contr), floored
 * at 0 (v1.7 bm-req-nrr; exp = monthly_expansion_rate, contr =
 * monthly_contraction_rate, both default 0 → degenerates to active × arpu);
 * cash rolls as cash(t) = cash(t−1) + mrr(t) − opex(t) − new(t) × cac with
 * cash(0) = starting_cash − launch acquisition.
 * Negative cash is legitimate insolvency, never clamped. Unit economics reuse
 * the Task 6 rules from engine/simulator.ts (LTV = arpu × gm / churn; payback =
 * cac / (arpu × gm); churn = 0 keeps the Task 6 Infinity guard — LTV
 * unverifiable).
 */
import type { BLOCK_KEY } from "../schema/bm_schemas.js";
import { computeNrrPct, financialSimulator, NRR_HEALTHY_PCT } from "./simulator.js";

const DEFAULT_MONTHS = 36;
// Task 9b decision (B) — ratifies review carry-over I-3: the launch cohort is
// funded at 30% of starting_cash and that acquisition spend is deducted from
// cash (not sunk free). Documented assumption: 30% of cash earmarked for
// launch acquisition; the remaining 70% is runway until MRR ramps.
export const LAUNCH_CASH_RATIO = 0.3;
// v1.1 Task 2 — fundraising milestone waterline: a startup should start
// fundraising once its cash falls below 3 months of fixed opex. Kept as the
// default value source for fundraising_warning_months (v1.2 Task 1).
export const FUNDRAISING_RESERVE_MONTHS = 3;

/** v1.2 Task 1 — waterline base mode. "fixed_opex" uses the month's fixed
 *  opex (v1.1 behavior); "total_outflow" adds the month's acquisition spend
 *  (new_customers × cac) to the base. */
export type FundraisingThresholdMode = "fixed_opex" | "total_outflow";
const LTV_CAC_HEALTHY = 3.0;
const PAYBACK_HEALTHY_MONTHS = 12;
const CHURN_HEALTHY_THRESHOLD = 0.08;
const RUNWAY_HEALTHY_MONTHS = 6;
const DEFAULT_TRIALS = 1_000;

// ---------------------------------------------------------------------------
// runSimulation
// ---------------------------------------------------------------------------

export interface SimulationRunParams {
  cac: number;
  arpu: number;
  monthly_churn_rate: number;
  fixed_opex_monthly: number;
  starting_cash: number;
  /** Projection horizon; defaults to 36 months (Skill 4 Step 1). */
  months?: number;
  /** Optional launch-cohort seed (Task 9b). When provided it replaces the
   *  30%-of-cash launch cohort; its acquisition cost is still deducted from
   *  cash. Schema-enforced non-negative integer; 0 is a documented
   *  degenerate-but-valid seed (no acquisition, zero MRR base). */
  initial_customers?: number;
  /** v1.2 Task 1: waterline base mode; defaults to "fixed_opex" (v1.1
   *  behavior). Schema-enforced to the two ratified values. */
  fundraising_threshold_mode?: FundraisingThresholdMode;
  /** v1.2 Task 1: months of base spend forming the waterline; defaults to
   *  FUNDRAISING_RESERVE_MONTHS (3). Schema-enforced integer ≥ 1. */
  fundraising_warning_months?: number;
  /** v1.7 (bm-req-nrr): monthly net revenue expansion rate; engine default 0
   *  （重現 1.6.1 行為）. Schema-enforced range 0..1. */
  monthly_expansion_rate?: number;
  /** v1.7 (bm-req-nrr): monthly revenue contraction rate; engine default 0.
   *  Schema-enforced range 0..1. */
  monthly_contraction_rate?: number;
}

export interface MonthlyRow {
  month: number;
  new_customers: number;
  lost_customers: number;
  active_customers: number;
  mrr: number;
  opex: number;
  /** Monthly acquisition spend: new_customers × cac (Task 9b). */
  acquisition_cost: number;
  cash_balance: number;
}

export interface UnitEconomics {
  ltv: number | null;
  ltv_cac_ratio: number | null;
  payback_months: number | null;
  benchmarks_met: {
    ltv_cac: boolean;
    payback: boolean;
    /** v1.7 (bm-req-nrr): NRR ≥ NRR_HEALTHY_PCT（110%）。 */
    nrr: boolean;
  };
}

export interface SimulationRunResult {
  monthly: MonthlyRow[];
  unit_economics: UnitEconomics;
  /** 1-based month index of the first cash_balance < 0, or null if solvent. */
  first_negative_month: number | null;
  /** 1-based month index of the first cash_balance below the fundraising
   *  waterline (fundraising_warning_months × per-month base, where the base
   *  is fixed opex or opex + acquisition spend depending on
   *  fundraising_threshold_mode), or null when the projection never crosses
   *  it. */
  recommended_fundraising_month: number | null;
  /** True when starting cash cannot cover the launch-cohort acquisition
   *  spend (cash after t=0 deduction is < 0). */
  insolvent_at_launch: boolean;
  /** v1.7 (bm-req-nrr): 淨收入留存率 %，window = min(12, months) —
   *  (1 + exp − contr − churn)^window × 100（共用 computeNrrPct）。 */
  nrr_pct: number;
}

function unitEconomics(
  cac: number,
  arpu: number,
  churn: number,
  nrrPct: number
): UnitEconomics {
  // Reuse the Task 6 rules. pricing_model is required by the Task 6 input type
  // but plays no part in its §二 formulas; "Subscription" is the neutral
  // default for the simulation context.
  const ue = financialSimulator({
    pricing_model: "Subscription",
    estimated_cac: cac,
    estimated_arpu: arpu,
    monthly_churn_rate: churn
  });
  return {
    ltv: ue.ltv,
    ltv_cac_ratio: ue.ltv_cac_ratio,
    payback_months: ue.payback_months,
    benchmarks_met: {
      // Task 6 rule: LTV/CAC ≥ 3.0. churn = 0 makes LTV Infinity → the Task 6
      // guard downgrades the verdict to CAUTION ("無限留存需驗證"), so the
      // benchmark is NOT claimed as met in that case.
      ltv_cac:
        ue.ltv_cac_ratio !== null &&
        ue.ltv_cac_ratio >= LTV_CAC_HEALTHY &&
        churn > 0,
      payback:
        ue.payback_months !== null && ue.payback_months < PAYBACK_HEALTHY_MONTHS,
      // v1.7 (bm-req-nrr): NRR ≥ 110% 健康下緣（財務機制 §二.4）。
      nrr: nrrPct >= NRR_HEALTHY_PCT
    }
  };
}

export function runSimulation(input: SimulationRunParams): SimulationRunResult {
  const months = input.months ?? DEFAULT_MONTHS;
  const {
    cac,
    arpu,
    monthly_churn_rate: churn,
    fixed_opex_monthly: opex,
    starting_cash,
    monthly_expansion_rate: expansion = 0,
    monthly_contraction_rate: contraction = 0
  } = input;

  const monthly: MonthlyRow[] = [];
  // Task 9b decision (B): the launch cohort is funded at LAUNCH_CASH_RATIO of
  // starting_cash and that acquisition spend is deducted from cash. An
  // explicit initial_customers seed overrides the 30% cohort (its acquisition
  // cost is still deducted — negative cash is legitimate insolvency).
  const seedCustomers =
    input.initial_customers ??
    Math.floor((starting_cash * LAUNCH_CASH_RATIO) / cac);
  let active = seedCustomers;
  let cash = starting_cash - seedCustomers * cac;
  // v1.1 Task 2: launch-instant insolvency — the t=0 acquisition deduction
  // already drives cash below zero before month 1 even runs.
  const insolventAtLaunch = cash < 0;
  let firstNegativeMonth: number | null = null;
  let recommendedFundraisingMonth: number | null = null;
  // v1.2 Task 1: parameterized waterline. Defaults reproduce v1.1 exactly
  // (fixed_opex × FUNDRAISING_RESERVE_MONTHS).
  const thresholdMode = input.fundraising_threshold_mode ?? "fixed_opex";
  const warningMonths =
    input.fundraising_warning_months ?? FUNDRAISING_RESERVE_MONTHS;

  for (let t = 1; t <= months; t++) {
    const prevActive = active; // v1.7: 上月基數（擴縮收入基準）
    const newCustomers = Math.floor(active / 12); // acquisition = active/12
    const lostCustomers = Math.floor(active * churn);
    active = Math.max(0, active + newCustomers - lostCustomers);
    const acquisitionCost = newCustomers * cac;
    // v1.7 (bm-req-nrr): MRR = active(t)×arpu + active(t−1)×arpu×(exp − contr)，
    // 下界 0（MRR 永不為負）。exp = contr = 0 時精確退化為 active×arpu —
    // 1.6.1 行為，向後相容測試釘住。
    const mrr = Math.max(
      0,
      active * arpu + prevActive * arpu * (expansion - contraction)
    );
    cash = cash + mrr - opex - acquisitionCost;
    if (cash < 0 && firstNegativeMonth === null) {
      firstNegativeMonth = t;
    }
    // v1.2 Task 1: the waterline base is computed per month — fixed_opex
    // uses that month's fixed opex (v1.1 behavior); total_outflow adds the
    // month's acquisition spend. The t=0 launch-cohort deduction never
    // enters the base.
    const waterlineBase =
      thresholdMode === "total_outflow" ? opex + acquisitionCost : opex;
    if (
      cash < warningMonths * waterlineBase &&
      recommendedFundraisingMonth === null
    ) {
      recommendedFundraisingMonth = t;
    }
    monthly.push({
      month: t,
      new_customers: newCustomers,
      lost_customers: lostCustomers,
      active_customers: active,
      mrr,
      opex,
      acquisition_cost: acquisitionCost,
      cash_balance: cash
    });
  }

  // v1.7 (bm-req-nrr): NRR 以 min(12, months) 為複利視野（月度口徑公式，
  // 財務機制 §二.4）。
  const nrrPct = computeNrrPct(
    churn,
    expansion,
    contraction,
    Math.min(12, months)
  );
  return {
    monthly,
    unit_economics: unitEconomics(cac, arpu, churn, nrrPct),
    first_negative_month: firstNegativeMonth,
    recommended_fundraising_month: recommendedFundraisingMonth,
    insolvent_at_launch: insolventAtLaunch,
    nrr_pct: nrrPct
  };
}

// ---------------------------------------------------------------------------
// sensitivityAnalysis
// ---------------------------------------------------------------------------

export interface VariableRanges {
  /** [min, max] sampling bounds; positive values are the caller's duty. */
  cac: [number, number];
  churn: [number, number];
}

export interface SensitivityBaseParams {
  arpu?: number;
  fixed_opex_monthly?: number;
  starting_cash?: number;
  months?: number;
}

export interface SensitivityParams {
  variable_ranges: VariableRanges;
  trials?: number;
  /** Overrides for the runSimulation params the tool schema does not carry. */
  base?: SensitivityBaseParams;
}

export interface TornadoEntry {
  variable: "cac" | "churn";
  /** Spread (max − min) of the final-month cash balance across the sweep. */
  impact_range: number;
}

export interface SensitivityResult {
  trials: number;
  insolvency_risk_pct: number;
  /** Per-month cash percentiles across trials (month 1 … months). */
  percentiles: { p10: number[]; p50: number[]; p90: number[] };
  tornado: TornadoEntry[];
}

/** Documented defaults for the simulation params the tool schema omits. */
const DEFAULT_BASE = {
  arpu: 100,
  fixed_opex_monthly: 25_000,
  starting_cash: 100_000,
  months: DEFAULT_MONTHS
} as const;

/**
 * mulberry32 — small fast seeded PRNG. Same seed → identical stream, which is
 * what pins the "same seed → deep-equal output" requirement.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Linear-interpolated percentile over a pre-sorted sample. */
function percentile(sorted: number[], q: number): number {
  if (sorted.length === 1) return sorted[0];
  const rank = q * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (rank - lo) * (sorted[hi] - sorted[lo]);
}

function resolveBase(base?: SensitivityBaseParams): Required<SensitivityBaseParams> {
  return { ...DEFAULT_BASE, ...base };
}

function sampleSimulation(params: SensitivityParams, cac: number, churn: number) {
  const base = resolveBase(params.base);
  return runSimulation({
    cac,
    arpu: base.arpu,
    monthly_churn_rate: churn,
    fixed_opex_monthly: base.fixed_opex_monthly,
    starting_cash: base.starting_cash,
    months: base.months
  });
}

/**
 * v1.8 (bm-req-cash-percentiles): shared trial-sweep loop — the "trial loop
 * pattern" extracted from sensitivityAnalysis. Runs one simulation per trial
 * (caller-supplied sampler; it consumes the shared mulberry32 stream in a
 * fixed order) and collects the per-trial monthly cash_balance trajectories.
 * Insolvency definition mirrors sensitivity: any month with cash_balance < 0.
 */
interface TrialSweepResult {
  /** One row per trial: the monthly cash_balance series. */
  trajectories: number[][];
  /** Trials whose projection hits cash_balance < 0 in any month. */
  insolventTrials: number;
}

function runTrialSweep(
  trials: number,
  simulateTrial: () => SimulationRunResult
): TrialSweepResult {
  const trajectories: number[][] = [];
  let insolventTrials = 0;
  for (let i = 0; i < trials; i++) {
    const result = simulateTrial();
    trajectories.push(result.monthly.map((m) => m.cash_balance));
    if (result.monthly.some((m) => m.cash_balance < 0)) {
      insolventTrials += 1;
    }
  }
  return { trajectories, insolventTrials };
}

/**
 * v1.8 (bm-req-cash-percentiles): per-month percentile columns across the
 * trial sweep — shared by sensitivityAnalysis and cashPercentiles. For each
 * month the cross-trial cash column is sorted, then p10/p50/p90 are extracted
 * with the existing linear-interpolation percentile().
 */
function cashPercentileColumns(
  trajectories: number[][],
  months: number
): { p10: number[]; p50: number[]; p90: number[] } {
  const p10: number[] = [];
  const p50: number[] = [];
  const p90: number[] = [];
  for (let monthIdx = 0; monthIdx < months; monthIdx++) {
    const column = trajectories.map((row) => row[monthIdx]).sort((a, b) => a - b);
    p10.push(percentile(column, 0.1));
    p50.push(percentile(column, 0.5));
    p90.push(percentile(column, 0.9));
  }
  return { p10, p50, p90 };
}

export function sensitivityAnalysis(
  input: SensitivityParams,
  seed?: number
): SensitivityResult {
  const trials = input.trials ?? DEFAULT_TRIALS;
  const rng = mulberry32(seed ?? Math.floor(Date.now() % 4294967296));
  const { cac: cacRange, churn: churnRange } = input.variable_ranges;
  const base = resolveBase(input.base);

  // v1.8: the trial loop and the per-month percentile columns are now the
  // shared runTrialSweep / cashPercentileColumns helpers (also used by
  // cashPercentiles). The rng consumption order (cac first, then churn per
  // trial) is unchanged, so seeded outputs stay bit-identical to v1.7.
  const { trajectories, insolventTrials } = runTrialSweep(trials, () => {
    const cac = cacRange[0] + rng() * (cacRange[1] - cacRange[0]);
    const churn = churnRange[0] + rng() * (churnRange[1] - churnRange[0]);
    return sampleSimulation(input, cac, churn);
  });

  const months = base.months;
  const { p10, p50, p90 } = cashPercentileColumns(trajectories, months);

  // Tornado: deterministic 3-point sweep per variable (low/mid/high) with the
  // other variable held at its midpoint; outcome = final-month cash balance.
  const mid = (range: [number, number]) => (range[0] + range[1]) / 2;
  const finalCash = (cac: number, churn: number) => {
    const result = sampleSimulation(input, cac, churn);
    return result.monthly[result.monthly.length - 1].cash_balance;
  };
  const tornado: TornadoEntry[] = (["cac", "churn"] as const).map((variable) => {
    const points = [0, 0.5, 1]; // lo / mid / hi as range fractions
    const finals = points.map((frac) => {
      const cacPoint =
        variable === "cac"
          ? cacRange[0] + frac * (cacRange[1] - cacRange[0])
          : mid(cacRange);
      const churnPoint =
        variable === "churn"
          ? churnRange[0] + frac * (churnRange[1] - churnRange[0])
          : mid(churnRange);
      return finalCash(cacPoint, churnPoint);
    });
    return {
      variable,
      impact_range: Math.max(...finals) - Math.min(...finals)
    };
  });

  return {
    trials,
    insolvency_risk_pct: (insolventTrials / trials) * 100,
    percentiles: { p10, p50, p90 },
    tornado
  };
}

// ---------------------------------------------------------------------------
// cashPercentiles (v1.8 — bm-req-cash-percentiles)
// ---------------------------------------------------------------------------

/** { low, high } sampling bounds for one cash variable (same shape as the
 *  tool schema's variable_ranges entries). */
export interface CashRange {
  low: number;
  high: number;
}

export interface CashVariableRanges {
  cac?: CashRange;
  arpu?: CashRange;
  churn?: CashRange;
  opex?: CashRange;
}

export interface CashPercentilesParams {
  cac: number;
  arpu: number;
  monthly_churn_rate: number;
  fixed_opex_monthly: number;
  starting_cash: number;
  /** Projection horizon; defaults to 36 months (schema default 36). */
  months?: number;
  monthly_expansion_rate?: number;
  monthly_contraction_rate?: number;
  /** Parameters WITH a range are uniformly sampled per trial; parameters
   *  WITHOUT one stay fixed at the explicit baseline value. */
  variable_ranges?: CashVariableRanges;
  trials?: number;
}

export interface CashPercentilesResult {
  trials: number;
  insolvency_risk_pct: number;
  /** Per-month cash percentiles across trials (month 1 … months); each array
   *  has exactly `months` entries. */
  percentiles: { p10: number[]; p50: number[]; p90: number[] };
}

/**
 * v1.8 (bm-req-cash-percentiles): Monte Carlo cash percentiles. Pure explicit
 * params (design §5-7) — no session. Parameters with a variable_ranges entry
 * are sampled uniformly in [low, high] per trial from the shared mulberry32
 * stream (fixed sampling order cac → arpu → churn → opex); parameters without
 * one stay fixed at the explicit baseline value. Each trial runs one
 * runSimulation (same rolling projection as bm_simulation_run), then the
 * per-month cash_balance columns are reduced to p10/p50/p90 with the existing
 * linear-interpolation percentile(). Insolvency mirrors sensitivityAnalysis:
 * any month with cash_balance < 0. Omitted seed = time-seeded (same
 * production behavior as sensitivityAnalysis).
 */
export function cashPercentiles(
  input: CashPercentilesParams,
  seed?: number
): CashPercentilesResult {
  const trials = input.trials ?? DEFAULT_TRIALS;
  const months = input.months ?? DEFAULT_MONTHS;
  const rng = mulberry32(seed ?? Math.floor(Date.now() % 4294967296));
  const ranges = input.variable_ranges ?? {};

  const { trajectories, insolventTrials } = runTrialSweep(trials, () => {
    const cac = ranges.cac
      ? ranges.cac.low + rng() * (ranges.cac.high - ranges.cac.low)
      : input.cac;
    const arpu = ranges.arpu
      ? ranges.arpu.low + rng() * (ranges.arpu.high - ranges.arpu.low)
      : input.arpu;
    const churn = ranges.churn
      ? ranges.churn.low + rng() * (ranges.churn.high - ranges.churn.low)
      : input.monthly_churn_rate;
    const opex = ranges.opex
      ? ranges.opex.low + rng() * (ranges.opex.high - ranges.opex.low)
      : input.fixed_opex_monthly;
    return runSimulation({
      cac,
      arpu,
      monthly_churn_rate: churn,
      fixed_opex_monthly: opex,
      starting_cash: input.starting_cash,
      months,
      monthly_expansion_rate: input.monthly_expansion_rate,
      monthly_contraction_rate: input.monthly_contraction_rate
    });
  });

  return {
    trials,
    insolvency_risk_pct: (insolventTrials / trials) * 100,
    percentiles: cashPercentileColumns(trajectories, months)
  };
}

// ---------------------------------------------------------------------------
// feedbackLoop
// ---------------------------------------------------------------------------

export interface FeedbackLoopResults {
  payback_months: number;
  monthly_churn_rate: number;
  /** min(cash_balance) / monthly burn — computed by the caller. */
  runway_months: number;
}

export interface Diagnostic {
  code: "A" | "B" | "C";
  trigger: string;
  recommendation: string;
  canvas_blocks: BLOCK_KEY[];
}

export interface FeedbackLoopResult {
  diagnostics: Diagnostic[];
}

export function feedbackLoop(results: FeedbackLoopResults): FeedbackLoopResult {
  const diagnostics: Diagnostic[] = [];

  // 診斷 A: CAC 回本期 ≥ 12 個月 → 【通路 CHANNELS】轉向 PLG 產品驅動增長。
  if (results.payback_months >= PAYBACK_HEALTHY_MONTHS) {
    diagnostics.push({
      code: "A",
      trigger: `CAC 回本期 ${results.payback_months} 個月 ≥ ${PAYBACK_HEALTHY_MONTHS} 個月健康標準`,
      recommendation:
        "將【通路 CHANNELS】轉向 PLG 產品驅動增長，降低 CAC。",
      canvas_blocks: ["CHANNELS"]
    });
  }

  // 診斷 B: 月流失率 > 8% → 【顧客關係 CUSTOMER_RELATIONSHIPS】導入 Lock-in。
  if (results.monthly_churn_rate > CHURN_HEALTHY_THRESHOLD) {
    diagnostics.push({
      code: "B",
      trigger: `月流失率 ${(results.monthly_churn_rate * 100).toFixed(1)}% > ${CHURN_HEALTHY_THRESHOLD * 100}% 健康標準`,
      recommendation:
        "將【顧客關係 CUSTOMER_RELATIONSHIPS】導入 Lock-in 鎖入機制，提升留存率。",
      canvas_blocks: ["CUSTOMER_RELATIONSHIPS"]
    });
  }

  // 診斷 C: runway < 6 個月 → 【關鍵活動 KEY_ACTIVITIES】外包降固定成本，
  // 或【收益流 REVENUE_STREAMS】加入前置開辦費。
  if (results.runway_months < RUNWAY_HEALTHY_MONTHS) {
    diagnostics.push({
      code: "C",
      trigger: `Runway ${results.runway_months} 個月 < ${RUNWAY_HEALTHY_MONTHS} 個月健康標準`,
      recommendation:
        "將【關鍵活動 KEY_ACTIVITIES】外包以調降固定成本，或調整【收益流 REVENUE_STREAMS】加入前置開辦費。",
      canvas_blocks: ["KEY_ACTIVITIES", "REVENUE_STREAMS"]
    });
  }

  return { diagnostics };
}

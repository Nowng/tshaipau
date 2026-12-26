/**
 * src/engine/revenue_streams.ts — v1.2 Task 5: composite revenue streams
 * over a shared user pool (user-ratified spec, Boss Review §3).
 *
 * Semantics (binding, per task-5 brief + Boss Review §3):
 *  - 統一用戶池: the launch cohort is bought exactly like v1.1
 *    (floor(starting_cash × LAUNCH_CASH_RATIO / shared_cac)); the cohort
 *    acquisition spend is deducted from starting cash up front.
 *  - 獲客規則: fixed monthly new customers = floor(pool / 12), applied to
 *    the shared pool and to every stream's own paying base.
 *  - 多流並行: the whole pool is billed by all streams simultaneously.
 *    SUBSCRIPTION / ADD_ON / PAY_PER_USE bill arpu × base;
 *    PLATFORM_TAKE_RATE bills gmv_per_user_monthly × take_rate × base.
 *    Each stream churns independently (its own monthly_churn_rate, or 0
 *    when omitted); the shared pool churns with the average effective
 *    churn. All v1.1 rounding order and scan semantics are preserved so a
 *    single stream degenerates exactly to bm_simulation_run.
 *  - Blended metrics follow the Task 6 unit-economics rules (gross margin
 *    1.0). When blended LTV/CAC cannot be claimed (no shared_cac, or zero
 *    blended churn) the fields are null — JSON-safe, because Infinity does
 *    not survive the MCP JSON wire.
 *  - Cash timing, waterline (3 × fixed_opex_monthly) and insolvency scans
 *    mirror monte_carlo.ts exactly (scans start at month 1).
 */
import {
  FUNDRAISING_RESERVE_MONTHS,
  LAUNCH_CASH_RATIO
} from "./monte_carlo.js";
import { financialSimulator } from "./simulator.js";

/** Revenue stream classification (Boss Review §3 enum). */
export type RevenueStreamType =
  | "SUBSCRIPTION"
  | "PLATFORM_TAKE_RATE"
  | "ADD_ON"
  | "PAY_PER_USE";

/** One revenue stream definition; field applicability per stream_type. */
export interface RevenueStream {
  /** Display name, e.g. 企業訂閱費 / 交易抽成. Keys the breakdown. */
  name: string;
  stream_type: RevenueStreamType;
  /** Monthly revenue per paying user (SUBSCRIPTION / ADD_ON / PAY_PER_USE). */
  arpu?: number;
  /** GMV each stream user drives per month (PLATFORM_TAKE_RATE). */
  gmv_per_user_monthly?: number;
  /** Platform commission on GMV, e.g. 0.15 = 15% (PLATFORM_TAKE_RATE). */
  take_rate?: number;
  /** Independent monthly churn of this stream's paying base; 0 when omitted. */
  monthly_churn_rate?: number;
}

/** Input of the composite simulation (tool layer adds session_handle). */
export interface MultiRevenueInput {
  starting_cash: number;
  fixed_opex_monthly: number;
  /** Projection horizon; defaults to 36 (brief). */
  months?: number;
  /** Average blended customer acquisition cost; absent ⇒ free growth. */
  shared_cac?: number;
  revenue_streams: RevenueStream[];
}

/**
 * Blended (pool-level) unit economics. Dynamic key
 * `monthly_gmv_at_month_<N>` carries final-month GMV (N = actual months).
 */
export interface MultiRevenueBlendedMetrics {
  /** Final-month total revenue / final shared pool (0 when pool is empty). */
  blended_arpu: number;
  /** Blended LTV at the Task 6 rules; null when not claimable. */
  blended_ltv: number | null;
  /** Blended LTV / shared_cac; null when not claimable. */
  overall_ltv_cac_ratio: number | null;
  /** Dynamic key `monthly_gmv_at_month_<N>` (N = actual months). */
  [dynamicKey: string]: number | null;
}

/**
 * Composite result (Boss Review §3 output shape). Besides the fixed fields
 * it carries the dynamic key `revenue_breakdown_month_<N>` (N = actual
 * months), holding the same object as `revenue_breakdown_final_month`.
 */
export interface MultiRevenueResult {
  blended_metrics: MultiRevenueBlendedMetrics;
  /** Fixed alias: per-stream revenue of the final simulated month. */
  revenue_breakdown_final_month: Record<string, number>;
  /** First month with cash < 0, or null when solvent throughout. */
  first_negative_month: number | null;
  /** First month cash drops below 3 × fixed_opex_monthly, or null. */
  recommended_fundraising_month: number | null;
  /** Dynamic key `revenue_breakdown_month_<N>` (N = actual months). */
  [dynamicKey: string]: unknown;
}

/** Projection horizon default (brief); monte_carlo's is not exported. */
const DEFAULT_MONTHS = 36;

/**
 * Revenue one stream bills in a month, given its independently billed
 * paying base. TAKE_RATE converts GMV at take_rate; all other types bill
 * arpu directly. Missing fields count as 0 (the schema enforces which
 * fields each stream_type must carry).
 */
function streamRevenue(stream: RevenueStream, base: number): number {
  if (stream.stream_type === "PLATFORM_TAKE_RATE") {
    return (stream.gmv_per_user_monthly ?? 0) * (stream.take_rate ?? 0) * base;
  }
  return (stream.arpu ?? 0) * base;
}

/**
 * Runs the composite multi-revenue projection over the shared user pool.
 * Pure function; no session or randomness involved.
 */
export function multiRevenueSimulation(
  input: MultiRevenueInput
): MultiRevenueResult {
  const months = input.months ?? DEFAULT_MONTHS;
  const { starting_cash, fixed_opex_monthly, revenue_streams: streams } = input;
  const cac = input.shared_cac ?? 0;

  // Defensive guards for direct (non-MCP) callers: the tool path is already
  // schema-guarded (months 1–1200, streams .min(1)), so these never fire via
  // the MCP surface. months < 1 would skip the scan loop entirely, and an
  // empty stream list would divide by zero in the pooled-churn average.
  if (months < 1) {
    throw new Error("multiRevenueSimulation: months must be >= 1");
  }
  if (streams.length === 0) {
    throw new Error(
      "multiRevenueSimulation: revenue_streams must not be empty"
    );
  }

  // 統一用戶池: launch cohort bought with the v1.1 rule; the acquisition
  // spend is deducted from starting cash immediately. No shared_cac ⇒ no
  // paid cohort (free growth).
  const cohort = cac > 0
    ? Math.floor((starting_cash * LAUNCH_CASH_RATIO) / cac)
    : 0;
  let cash = starting_cash - cohort * cac;

  // Shared pool + per-stream paying bases all start at the cohort size.
  let pool = cohort;
  const streamBases = streams.map(() => cohort);
  // The shared pool churns with the blended (mean effective) churn; each
  // stream additionally churns on its own rate.
  const poolChurn =
    streams.reduce((sum, s) => sum + (s.monthly_churn_rate ?? 0), 0) /
    streams.length;

  let firstNegativeMonth: number | null = null;
  let recommendedFundraisingMonth: number | null = null;
  let finalTotalRevenue = 0;
  let finalMonthlyGmv = 0;

  for (let t = 1; t <= months; t++) {
    // v1.1 acquisition/churn rules, identical rounding order: growth first
    // (floor of pre-update base), then churn (floor of pre-update base).
    const newCustomers = Math.floor(pool / 12);
    pool = Math.max(0, pool + newCustomers - Math.floor(pool * poolChurn));
    for (let i = 0; i < streams.length; i++) {
      const churn = streams[i].monthly_churn_rate ?? 0;
      streamBases[i] = Math.max(
        0,
        streamBases[i] + newCustomers - Math.floor(streamBases[i] * churn)
      );
    }

    // 多流並行: every stream bills its own base on the post-update pool.
    let totalRevenue = 0;
    let monthlyGmv = 0;
    for (let i = 0; i < streams.length; i++) {
      totalRevenue += streamRevenue(streams[i], streamBases[i]);
      if (streams[i].stream_type === "PLATFORM_TAKE_RATE") {
        monthlyGmv +=
          (streams[i].gmv_per_user_monthly ?? 0) * streamBases[i];
      }
    }

    const acquisitionCost = newCustomers * cac;
    cash = cash + totalRevenue - fixed_opex_monthly - acquisitionCost;
    finalTotalRevenue = totalRevenue;
    finalMonthlyGmv = monthlyGmv;

    if (cash < 0 && firstNegativeMonth === null) {
      firstNegativeMonth = t;
    }
    if (
      cash < FUNDRAISING_RESERVE_MONTHS * fixed_opex_monthly &&
      recommendedFundraisingMonth === null
    ) {
      recommendedFundraisingMonth = t;
    }
  }

  // Per-stream breakdown of the final month, keyed by stream name.
  const finalBreakdown: Record<string, number> = {};
  for (let i = 0; i < streams.length; i++) {
    finalBreakdown[streams[i].name] = streamRevenue(streams[i], streamBases[i]);
  }

  // Blended unit economics on the Task 6 rules. Not claimable when there
  // is no cac or the blended churn is zero (LTV would be infinite; the JSON
  // wire cannot represent Infinity, so report null explicitly).
  const blendedArpu = pool > 0 ? finalTotalRevenue / pool : 0;
  let blendedLtv: number | null = null;
  let overallRatio: number | null = null;
  if (cac > 0 && poolChurn > 0) {
    const ue = financialSimulator({
      pricing_model: "Subscription",
      estimated_cac: cac,
      estimated_arpu: blendedArpu,
      monthly_churn_rate: poolChurn
    });
    if (ue.ltv !== null && Number.isFinite(ue.ltv)) {
      blendedLtv = ue.ltv;
    }
    if (ue.ltv_cac_ratio !== null && Number.isFinite(ue.ltv_cac_ratio)) {
      overallRatio = ue.ltv_cac_ratio;
    }
  }

  const blendedMetrics: MultiRevenueBlendedMetrics = {
    blended_arpu: blendedArpu,
    blended_ltv: blendedLtv,
    overall_ltv_cac_ratio: overallRatio
  };
  blendedMetrics[`monthly_gmv_at_month_${months}`] = finalMonthlyGmv;

  const result: MultiRevenueResult = {
    blended_metrics: blendedMetrics,
    revenue_breakdown_final_month: finalBreakdown,
    first_negative_month: firstNegativeMonth,
    recommended_fundraising_month: recommendedFundraisingMonth
  };
  // Dynamic month key follows the actual horizon (ratified output shape).
  result[`revenue_breakdown_month_${months}`] = finalBreakdown;
  return result;
}

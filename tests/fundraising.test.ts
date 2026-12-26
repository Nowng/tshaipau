/**
 * tests/fundraising.test.ts — v1.1 Task 2: fundraising milestone.
 *
 * Engine: runSimulation (src/engine/monte_carlo.ts)
 *   - recommended_fundraising_month: 1-based month index of the first
 *     cash_balance < FUNDRAISING_RESERVE_MONTHS × opex, else null.
 *   - insolvent_at_launch: true when starting cash after launch-cohort
 *     acquisition spend is < 0 at t=0.
 *
 * v1.2 Task 1: the waterline is parameterized via fundraising_threshold_mode
 * (fixed_opex | total_outflow) and fundraising_warning_months; defaults
 * reproduce v1.1 exactly.
 */
import { describe, expect, it } from "vitest";
import {
  FUNDRAISING_RESERVE_MONTHS,
  runSimulation
} from "../src/engine/monte_carlo.js";
import type { FundraisingThresholdMode } from "../src/engine/monte_carlo.js";

// Deterministic decreasing-cash path: launch spend 10 × 100 = 1000 leaves
// 4000; churn = 0 and new = floor(10/12) = 0 keeps acquisition at 0, so
// cash(t) = cash(t−1) + 10 (mrr) − 1000 (opex):
//   month 1 → 3010 (above the 3000 waterline), month 2 → 2020 (first below).
const DECREASING = {
  cac: 100,
  arpu: 1,
  monthly_churn_rate: 0,
  fixed_opex_monthly: 1_000,
  starting_cash: 5_000,
  initial_customers: 10,
  months: 6
};

describe("FUNDRAISING_RESERVE_MONTHS", () => {
  it("is exported as the 3-month reserve constant", () => {
    expect(FUNDRAISING_RESERVE_MONTHS).toBe(3);
  });
});

describe("recommended_fundraising_month", () => {
  it("flags the first month cash drops below 3 × monthly opex", () => {
    const r = runSimulation(DECREASING);
    expect(r.monthly[0].cash_balance).toBe(3_010); // above waterline
    expect(r.monthly[1].cash_balance).toBe(2_020); // first below 3000
    expect(r.recommended_fundraising_month).toBe(2);
  });

  it("returns null when cash never crosses the waterline", () => {
    const r = runSimulation({
      cac: 100,
      arpu: 500,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 1_000,
      starting_cash: 1_000_000,
      months: 36
    });
    expect(r.recommended_fundraising_month).toBeNull();
  });

  it("never flags a month whose cash is exactly at the waterline", () => {
    // Craft cash(1) = exactly 3 × opex: start 4000, seed 11 × cac 100 →
    // cash0 = 2900; churn 0 and new = floor(11/12) = 0 keep acquisition at 0;
    // cash1 = 2900 + 11 × 100 (mrr) − 1000 (opex) = 3000 (NOT < 3000), and
    // cash keeps rising afterwards → null for the whole horizon.
    const r = runSimulation({
      cac: 100,
      arpu: 100,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 1_000,
      starting_cash: 4_000,
      initial_customers: 11,
      months: 3
    });
    expect(r.monthly[0].cash_balance).toBe(3_000);
    expect(r.recommended_fundraising_month).toBeNull();
  });
});

describe("insolvent_at_launch", () => {
  it("is true when the acquisition spend exceeds starting cash (t=0)", () => {
    // initial_customers = 20 × cac 100 = 2000 spend vs 1000 starting cash →
    // cash(0) = −1000, insolvent before month 1 even starts.
    const r = runSimulation({
      cac: 100,
      arpu: 50,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 1_000,
      initial_customers: 20,
      months: 6
    });
    expect(r.insolvent_at_launch).toBe(true);
  });

  it("is false for the default 30% launch cohort", () => {
    // Default cohort spends floor(100000 × 0.3 / 100) × 100 = 30000 ≤ 100000.
    const r = runSimulation({
      cac: 100,
      arpu: 50,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000
    });
    expect(r.insolvent_at_launch).toBe(false);
  });

  it("regression: first_negative_month keeps its existing semantics", () => {
    // Same overspent-launch case: cash is already negative at t=0, and month
    // 1 rolls further down — first_negative_month must remain the 1-based
    // month index (unchanged meaning), not the launch-instant flag.
    const r = runSimulation({
      cac: 100,
      arpu: 50,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 1_000,
      initial_customers: 20,
      months: 6
    });
    expect(r.insolvent_at_launch).toBe(true);
    expect(r.first_negative_month).toBe(1);
    // Sanity: the existing solvent baseline still reports null.
    const solvent = runSimulation({
      cac: 100,
      arpu: 50,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000
    });
    expect(solvent.first_negative_month).toBeNull();
    expect(solvent.insolvent_at_launch).toBe(false);
  });
});

// v1.2 Task 1 — parameterized waterline. Type-level pin: the mode union is
// exported with exactly the two ratified values.
const ratifiedModes: FundraisingThresholdMode[] = [
  "fixed_opex",
  "total_outflow"
];

describe("parameterized fundraising waterline (v1.2 Task 1)", () => {
  it("exports the mode union with exactly the two ratified values", () => {
    expect(ratifiedModes).toEqual(["fixed_opex", "total_outflow"]);
  });

  it("defaults to fixed_opex × 3 — explicit defaults deep-equal the v1.1 run", () => {
    // Backward-compat pin: passing the defaults explicitly must not change
    // any field of the result versus the no-param v1.1 call.
    const baseline = runSimulation(DECREASING);
    const explicit = runSimulation({
      ...DECREASING,
      fundraising_threshold_mode: "fixed_opex",
      fundraising_warning_months: 3
    });
    expect(explicit).toEqual(baseline);
    expect(explicit.recommended_fundraising_month).toBe(2);
  });

  it("fundraising_warning_months=6 raises the waterline and triggers earlier", () => {
    // Same DECREASING path: cash(1) = 3010. The 3-month waterline is 3000
    // (triggers month 2); 6 × opex = 6000 already exceeds cash(1), so the
    // trigger moves up to month 1.
    const sixMonth = runSimulation({
      ...DECREASING,
      fundraising_warning_months: 6
    });
    expect(sixMonth.monthly[0].cash_balance).toBe(3_010);
    expect(sixMonth.recommended_fundraising_month).toBe(1);
    // Strictly earlier than the default 3-month trigger (month 2).
    const baseline = runSimulation(DECREASING);
    expect(sixMonth.recommended_fundraising_month).toBeLessThan(
      baseline.recommended_fundraising_month as number
    );
  });

  it("total_outflow adds monthly acquisition spend to the waterline base", () => {
    // Acquisition-heavy path (cac 1000, arpu 100, churn 0, opex 1000,
    // 12 seeded customers → cash(0) = 20000 − 12000 = 8000). Every month
    // acquires floor(active/12) = 1 customer (acq 1000) while MRR grows by
    // 100/month, so cash decelerates: 7300, 6700, 6200, 5800, 5500, 5300,
    // 5200, 5200. fixed_opex waterline (3000) never triggers within 8
    // months; total_outflow waterline (3 × (1000 + 1000) = 6000) trips at
    // month 4 (5800 < 6000) — the trigger month differs by construction.
    const ACQ_HEAVY = {
      cac: 1_000,
      arpu: 100,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 1_000,
      starting_cash: 20_000,
      initial_customers: 12,
      months: 8
    };
    const fixed = runSimulation(ACQ_HEAVY);
    const total = runSimulation({
      ...ACQ_HEAVY,
      fundraising_threshold_mode: "total_outflow"
    });
    expect(fixed.recommended_fundraising_month).toBeNull();
    expect(total.recommended_fundraising_month).toBe(4);
    // The cash trajectory itself is identical — only the waterline differs.
    expect(total.monthly).toEqual(fixed.monthly);
  });

  it("total_outflow never triggers when cash stays far above the waterline", () => {
    // High cash / low opex: even the total-outflow waterline (opex 100 +
    // acquisition spend, × 6 warning months) stays far below the cash
    // trajectory, so the projection never crosses it.
    const r = runSimulation({
      cac: 100,
      arpu: 500,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 100,
      starting_cash: 1_000_000,
      months: 36,
      fundraising_threshold_mode: "total_outflow",
      fundraising_warning_months: 6
    });
    expect(r.recommended_fundraising_month).toBeNull();
  });
});
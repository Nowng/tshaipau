/**
 * tests/fundraising.test.ts — v1.1 Task 2: fundraising milestone.
 *
 * Engine: runSimulation (src/engine/monte_carlo.ts)
 *   - recommended_fundraising_month: 1-based month index of the first
 *     cash_balance < FUNDRAISING_RESERVE_MONTHS × opex, else null.
 *   - insolvent_at_launch: true when starting cash after launch-cohort
 *     acquisition spend is < 0 at t=0.
 */
import { describe, expect, it } from "vitest";
import {
  FUNDRAISING_RESERVE_MONTHS,
  runSimulation
} from "../src/engine/monte_carlo.js";

describe("FUNDRAISING_RESERVE_MONTHS", () => {
  it("is exported as the 3-month reserve constant", () => {
    expect(FUNDRAISING_RESERVE_MONTHS).toBe(3);
  });
});

describe("recommended_fundraising_month", () => {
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
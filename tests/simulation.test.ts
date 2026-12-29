/**
 * tests/simulation.test.ts — Task 7: simulation trio (Skill 4).
 *
 * Engine: runSimulation / sensitivityAnalysis / feedbackLoop
 *         (src/engine/monte_carlo.ts)
 * Tools:  bm_simulation_run / bm_sensitivity_analysis /
 *         bm_simulation_feedback_loop via registerSimulationTools, plus the
 *         carryover guard test for bm_financial_simulator (Review Focus #4:
 *         estimated_cac = 0 must map to -32602, not a HEALTHY verdict).
 */
import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  feedbackLoop,
  runSimulation,
  sensitivityAnalysis
} from "../src/engine/monte_carlo.js";
import { financialSimulator } from "../src/engine/simulator.js";
import { createSession } from "../src/engine/session.js";
import {
  registerSimulationTools,
  registerSimulatorTools
} from "../src/handlers/tools.js";

const BASE_SIM = {
  cac: 100,
  arpu: 50,
  monthly_churn_rate: 0.05,
  fixed_opex_monthly: 1_000,
  starting_cash: 100_000
};

async function connectSimulationClient(): Promise<{
  client: Client;
  server: McpServer;
}> {
  const server = new McpServer({
    name: "tshaipau",
    version: "1.0.0"
  });
  registerSimulationTools(server);
  registerSimulatorTools(server);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport)
  ]);
  await client.request(
    {
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "test-client", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { client, server };
}

describe("runSimulation", () => {
  it("defaults to a 36-month projection with the full monthly row shape", () => {
    const r = runSimulation(BASE_SIM);
    expect(r.monthly).toHaveLength(36);
    r.monthly.forEach((row, i) => {
      expect(row.month).toBe(i + 1);
      expect(typeof row.new_customers).toBe("number");
      expect(typeof row.lost_customers).toBe("number");
      expect(typeof row.active_customers).toBe("number");
      expect(typeof row.mrr).toBe("number");
      expect(row.opex).toBe(1_000);
      expect(typeof row.cash_balance).toBe("number");
    });
  });

  it("honours an explicit months value", () => {
    const r = runSimulation({ ...BASE_SIM, months: 12 });
    expect(r.monthly).toHaveLength(12);
  });

  it("keeps cash non-negative across the horizon when starting_cash is huge", () => {
    const r = runSimulation({ ...BASE_SIM, starting_cash: 1_000_000_000 });
    expect(r.first_negative_month).toBeNull();
    for (const row of r.monthly) {
      expect(row.cash_balance).toBeGreaterThan(0);
    }
  });

  it("flags first_negative_month at the first month cash drops below zero", () => {
    // Documented model (Task 9b): launch cohort funded at 30% of starting_cash
    // = floor(1000 × 0.3 / 100) = 3 customers; launch acquisition = 3 × 100 = 300
    // → cash(0) = 700. churn 0 → lost = 0; new(t) = floor(3/12) = 0 → active
    // stays 3; mrr = 3 × 1 = 3/month; monthly acquisition = 0.
    // cash(1) = 700 + 3 − 600 = 103; cash(2) = 103 + 3 − 600 = −494.
    const r = runSimulation({
      cac: 100,
      arpu: 1,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 600,
      starting_cash: 1_000,
      months: 5
    });
    expect(r.monthly[0].cash_balance).toBe(103);
    expect(r.monthly[1].cash_balance).toBe(-494);
    expect(r.first_negative_month).toBe(2);
  });

  it("rolls cash_balance as previous cash + mrr − opex − acquisition cost, seeded at starting_cash minus the launch deduction, with mrr = active × arpu", () => {
    const r = runSimulation(BASE_SIM);
    // Task 9b: launch cohort = floor(100_000 × 0.3 / 100) = 300 customers;
    // launch acquisition = 300 × 100 = 30_000 → cash(0) = 70_000.
    let prev = BASE_SIM.starting_cash - 300 * BASE_SIM.cac;
    for (const row of r.monthly) {
      expect(row.mrr).toBe(row.active_customers * BASE_SIM.arpu);
      expect(row.cash_balance).toBeCloseTo(
        prev + row.mrr - row.opex - row.new_customers * BASE_SIM.cac,
        9
      );
      prev = row.cash_balance;
    }
  });

  it("applies the documented acquisition rule new = floor(active/12) and churn losses", () => {
    const r = runSimulation({ ...BASE_SIM, monthly_churn_rate: 0.1 });
    // Task 9b: launch cohort funded at 30% of starting_cash
    // = floor(100_000 × 0.3 / 100) = 300 active customers at month 0
    let active = 300;
    for (const row of r.monthly) {
      expect(row.new_customers).toBe(Math.floor(active / 12));
      expect(row.lost_customers).toBe(Math.floor(active * 0.1));
      active = active + row.new_customers - row.lost_customers;
      expect(row.active_customers).toBe(active);
    }
  });

  it("deducts the launch cohort acquisition cost from starting_cash (Task 9b)", () => {
    // cac 500, 30% launch budget of 100_000 → active = floor(30_000 / 500) = 60
    // → launch acquisition = 60 × 500 = 30_000 → cash(0) = 70_000.
    // Month 1: new = floor(60/12) = 5, lost = 0, active = 65, mrr = 65 × 100 = 6_500,
    // acquisition = 5 × 500 = 2_500.
    // cash(1) = 70_000 + 6_500 − 1_000 − 2_500 = 73_000.
    const r = runSimulation({
      cac: 500,
      arpu: 100,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000,
      months: 2
    });
    expect(r.monthly[0].active_customers).toBe(65);
    expect(r.monthly[0].cash_balance).toBe(73_000);
  });

  it("deducts monthly acquisition cost newCustomers × cac from cash (Task 9b)", () => {
    const r = runSimulation({ ...BASE_SIM, months: 1 });
    // Launch: active = floor(100_000 × 0.3 / 100) = 300 → cash(0) = 70_000.
    // Month 1: new = floor(300/12) = 25 → acquisition = 25 × 100 = 2_500;
    // lost = floor(300 × 0.05) = 15 → active = 310, mrr = 310 × 50 = 15_500.
    // Pre-9b formula (no acquisition deduction) would give
    // 70_000 + 15_500 − 1_000 = 84_500; the new exact figure is 82_000.
    expect(r.monthly[0].acquisition_cost).toBe(2_500);
    expect(70_000 + r.monthly[0].mrr - r.monthly[0].opex).toBe(84_500);
    expect(r.monthly[0].cash_balance).toBe(82_000);
  });

  it("adds acquisition_cost = new_customers × cac to every monthly row", () => {
    const r = runSimulation({ ...BASE_SIM, monthly_churn_rate: 0.1 });
    for (const row of r.monthly) {
      expect(row.acquisition_cost).toBe(row.new_customers * BASE_SIM.cac);
    }
  });

  it("uses initial_customers when provided and deducts its acquisition cost", () => {
    // active(0) = 200 (provided) → acquisition = 200 × 500 = 100_000
    // → cash(0) = 200_000 − 100_000 = 100_000.
    // Month 1: new = floor(200/12) = 16, lost = 0, active = 216,
    // mrr = 216 × 100 = 21_600, acquisition = 16 × 500 = 8_000.
    // cash(1) = 100_000 + 21_600 − 1_000 − 8_000 = 112_600.
    const r = runSimulation({
      cac: 500,
      arpu: 100,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 1_000,
      starting_cash: 200_000,
      months: 1,
      initial_customers: 200
    });
    expect(r.monthly[0].acquisition_cost).toBe(8_000);
    expect(r.monthly[0].cash_balance).toBe(112_600);
  });

  it("allows negative cash when initial_customers outspends starting_cash and surfaces it", () => {
    // active(0) = 200 → acquisition = 200 × 500 = 100_000 = starting_cash
    // → cash(0) = 0 (negative cash is legitimate insolvency, never clamped).
    // Month 1: new = 16, lost = floor(200 × 0.1) = 20, active = 196,
    // mrr = 196 × 10 = 1_960, acquisition = 16 × 500 = 8_000.
    // cash(1) = 0 + 1_960 − 1_000 − 8_000 = −7_040 < 0.
    const r = runSimulation({
      cac: 500,
      arpu: 10,
      monthly_churn_rate: 0.1,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000,
      months: 3,
      initial_customers: 200
    });
    expect(r.monthly[0].cash_balance).toBe(-7_040);
    expect(r.first_negative_month).toBe(1);
  });

  it("accepts initial_customers = 0 as a degenerate but valid seed (documented)", () => {
    // active(0) = 0 → nothing bought, cash(0) = starting_cash; new = floor(0/12) = 0
    // forever → active stays 0 and mrr = 0; cash decays by opex each month.
    const r = runSimulation({
      cac: 500,
      arpu: 100,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000,
      months: 3,
      initial_customers: 0
    });
    for (const row of r.monthly) {
      expect(row.active_customers).toBe(0);
      expect(row.new_customers).toBe(0);
      expect(row.acquisition_cost).toBe(0);
    }
    expect(r.monthly[0].cash_balance).toBe(99_000);
    expect(r.monthly[2].cash_balance).toBe(97_000);
  });

  it("is deterministic: identical inputs produce deep-equal results (Task 9b guard)", () => {
    const input = { ...BASE_SIM, initial_customers: 150 };
    expect(runSimulation(input)).toEqual(runSimulation(input));
  });

  it("benchmarks_met mirrors the Task 6 unit-economics rules", () => {
    // ltv = 100 × 1.0 / 0.05 = 2000; ratio = 2000/300 ≈ 6.67 ≥ 3 → true;
    // payback = 300/100 = 3 < 12 → true.
    const healthy = runSimulation({
      cac: 300,
      arpu: 100,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000
    });
    expect(healthy.unit_economics.ltv).toBe(2_000);
    expect(healthy.unit_economics.ltv_cac_ratio).toBeCloseTo(6.67, 2);
    expect(healthy.unit_economics.payback_months).toBe(3);
    // v1.7: churn 0.05、exp/contr 預設 0 → NRR = 0.95^12×100 ≈ 54.04% < 110 → false。
    expect(healthy.unit_economics.benchmarks_met).toEqual({
      ltv_cac: true,
      payback: true,
      nrr: false
    });

    // ratio = 2000/2500 = 0.8 < 3 → false; payback = 25 ≥ 12 → false.
    const bad = runSimulation({
      cac: 2_500,
      arpu: 100,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000
    });
    expect(bad.unit_economics.benchmarks_met).toEqual({
      ltv_cac: false,
      payback: false,
      nrr: false // v1.7: churn 0.05 → NRR ≈ 54.04% < 110
    });

    // ltv = 100/0.01 = 10000; ratio = 10000/3000 ≈ 3.33 ≥ 3 → ltv_cac true;
    // payback = 3000/100 = 30 ≥ 12 → payback false.
    const slow = runSimulation({
      cac: 3_000,
      arpu: 100,
      monthly_churn_rate: 0.01,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000
    });
    expect(slow.unit_economics.ltv_cac_ratio).toBeCloseTo(3.33, 2);
    expect(slow.unit_economics.benchmarks_met).toEqual({
      ltv_cac: true,
      payback: false,
      nrr: false // v1.7: churn 0.01 → NRR = 0.99^12×100 ≈ 88.64% < 110
    });
  });

  it("keeps the Task 6 churn=0 Infinity guard: ltv_cac benchmark not claimed", () => {
    const r = runSimulation({
      ...BASE_SIM,
      cac: 300,
      arpu: 100,
      monthly_churn_rate: 0
    });
    expect(r.unit_economics.ltv).toBe(Infinity);
    expect(r.unit_economics.ltv_cac_ratio).toBe(Infinity);
    expect(r.unit_economics.benchmarks_met.ltv_cac).toBe(false); // 無限留存需驗證
    expect(r.unit_economics.benchmarks_met.payback).toBe(true); // 300/100 = 3 < 12
    // v1.7: churn 0 + exp/contr 預設 0 → NRR = 1.0^12×100 = 100% < 110 → false。
    expect(r.unit_economics.benchmarks_met.nrr).toBe(false);
    expect(r.nrr_pct).toBe(100);
  });
});

describe("sensitivityAnalysis", () => {
  it("is deterministic for a fixed seed: same seed → deep-equal output", () => {
    const input = {
      variable_ranges: { cac: [50, 500], churn: [0.01, 0.2] },
      trials: 200
    };
    expect(sensitivityAnalysis(input, 42)).toEqual(
      sensitivityAnalysis(input, 42)
    );
  });

  it("defaults to 1000 trials", () => {
    const r = sensitivityAnalysis(
      { variable_ranges: { cac: [100, 200], churn: [0.01, 0.1] } },
      7
    );
    expect(r.trials).toBe(1_000);
  });

  it("reports insolvency_risk_pct within 0..100", () => {
    const r = sensitivityAnalysis(
      { variable_ranges: { cac: [100, 500], churn: [0.01, 0.3] }, trials: 100 },
      1
    );
    expect(r.insolvency_risk_pct).toBeGreaterThanOrEqual(0);
    expect(r.insolvency_risk_pct).toBeLessThanOrEqual(100);
  });

  it("flags insolvency when burn outruns revenue across every trial", () => {
    // opex 50k vs starting cash 10k and arpu 1 → Task 9b launch cohort
    // (floor(10k × 0.3 / cac) ∈ [3, 30], cash after launch ≈ 7k) generates at
    // most ~32 mrr — every trial goes cash-negative in month 1.
    const r = sensitivityAnalysis(
      {
        variable_ranges: { cac: [100, 1_000], churn: [0.1, 0.5] },
        trials: 50,
        base: {
          arpu: 1,
          fixed_opex_monthly: 50_000,
          starting_cash: 10_000,
          months: 12
        }
      },
      3
    );
    expect(r.insolvency_risk_pct).toBe(100);
  });

  it("reports zero insolvency risk when revenue comfortably covers burn", () => {
    const r = sensitivityAnalysis(
      {
        variable_ranges: { cac: [10, 100], churn: [0, 0.1] },
        trials: 50,
        base: {
          arpu: 1_000,
          fixed_opex_monthly: 100,
          starting_cash: 1_000_000,
          months: 12
        }
      },
      4
    );
    expect(r.insolvency_risk_pct).toBe(0);
  });

  it("orders percentiles p10 ≤ p50 ≤ p90 per month, strictly where variance exists", () => {
    const r = sensitivityAnalysis(
      {
        variable_ranges: { cac: [100, 500], churn: [0.01, 0.3] },
        trials: 100,
        base: {
          arpu: 100,
          fixed_opex_monthly: 5_000,
          starting_cash: 50_000,
          months: 12
        }
      },
      11
    );
    expect(r.percentiles.p10).toHaveLength(12);
    expect(r.percentiles.p50).toHaveLength(12);
    expect(r.percentiles.p90).toHaveLength(12);
    let strictMonthFound = false;
    r.percentiles.p10.forEach((p10v, i) => {
      const p50v = r.percentiles.p50[i];
      const p90v = r.percentiles.p90[i];
      expect(p10v).toBeLessThanOrEqual(p50v);
      expect(p50v).toBeLessThanOrEqual(p90v);
      if (p10v < p90v) strictMonthFound = true;
    });
    expect(strictMonthFound).toBe(true);
  });

  it("produces one tornado entry per sampled variable with a non-negative impact range", () => {
    const r = sensitivityAnalysis(
      { variable_ranges: { cac: [100, 500], churn: [0.01, 0.3] }, trials: 100 },
      12
    );
    expect(r.tornado).toHaveLength(2);
    expect(r.tornado.map((t) => t.variable).sort()).toEqual(["cac", "churn"]);
    for (const t of r.tornado) {
      expect(t.impact_range).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("feedbackLoop", () => {
  it("diagnoses A (payback ≥ 12) pointing at CHANNELS / PLG", () => {
    const r = feedbackLoop({
      payback_months: 18,
      monthly_churn_rate: 0.02,
      runway_months: 24
    });
    expect(r.diagnostics).toHaveLength(1);
    expect(r.diagnostics[0].code).toBe("A");
    expect(r.diagnostics[0].canvas_blocks).toEqual(["CHANNELS"]);
    expect(r.diagnostics[0].trigger).toContain("18");
  });

  it("treats payback of exactly 12 months as diagnostic A (≥ 12)", () => {
    const r = feedbackLoop({
      payback_months: 12,
      monthly_churn_rate: 0.02,
      runway_months: 24
    });
    expect(r.diagnostics.map((d) => d.code)).toEqual(["A"]);
  });

  it("diagnoses B (churn > 0.08) pointing at CUSTOMER_RELATIONSHIPS lock-in", () => {
    const r = feedbackLoop({
      payback_months: 6,
      monthly_churn_rate: 0.15,
      runway_months: 24
    });
    expect(r.diagnostics).toHaveLength(1);
    expect(r.diagnostics[0].code).toBe("B");
    expect(r.diagnostics[0].canvas_blocks).toEqual(["CUSTOMER_RELATIONSHIPS"]);
  });

  it("does not fire B at churn exactly 0.08 (strictly greater)", () => {
    const r = feedbackLoop({
      payback_months: 6,
      monthly_churn_rate: 0.08,
      runway_months: 24
    });
    expect(r.diagnostics).toEqual([]);
  });

  it("diagnoses C (runway < 6) pointing at KEY_ACTIVITIES outsourcing / REVENUE_STREAMS upfront fee", () => {
    const r = feedbackLoop({
      payback_months: 6,
      monthly_churn_rate: 0.02,
      runway_months: 4
    });
    expect(r.diagnostics).toHaveLength(1);
    expect(r.diagnostics[0].code).toBe("C");
    expect(r.diagnostics[0].canvas_blocks).toEqual([
      "KEY_ACTIVITIES",
      "REVENUE_STREAMS"
    ]);
  });

  it("does not fire C at runway exactly 6 (strictly less)", () => {
    const r = feedbackLoop({
      payback_months: 6,
      monthly_churn_rate: 0.02,
      runway_months: 6
    });
    expect(r.diagnostics).toEqual([]);
  });

  it("returns empty diagnostics for healthy inputs", () => {
    const r = feedbackLoop({
      payback_months: 6,
      monthly_churn_rate: 0.05,
      runway_months: 12
    });
    expect(r.diagnostics).toEqual([]);
  });

  it("stacks all three diagnostics in A → B → C order", () => {
    const r = feedbackLoop({
      payback_months: 18,
      monthly_churn_rate: 0.15,
      runway_months: 4
    });
    expect(r.diagnostics.map((d) => d.code)).toEqual(["A", "B", "C"]);
  });
});

describe("simulation tools (MCP round-trip)", () => {
  it("registers all three simulation tools", async () => {
    const { client, server } = await connectSimulationClient();
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toContain("bm_simulation_run");
    expect(names).toContain("bm_sensitivity_analysis");
    expect(names).toContain("bm_simulation_feedback_loop");
    await client.close();
    await server.close();
  });

  it("bm_simulation_run returns a 36-month projection with unit economics", async () => {
    const { client, server } = await connectSimulationClient();
    const result = await client.callTool({
      name: "bm_simulation_run",
      arguments: {
        cac: 300,
        arpu: 100,
        monthly_churn_rate: 0.05,
        fixed_opex_monthly: 1_000,
        starting_cash: 100_000
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.monthly).toHaveLength(36);
    expect(
      (sc.unit_economics as { benchmarks_met: unknown }).benchmarks_met
    ).toEqual({ ltv_cac: true, payback: true, nrr: false }); // v1.7: churn 0.05 → NRR ≈ 54% < 110
    expect(sc.first_negative_month).toBeNull();
    await client.close();
    await server.close();
  });

  it("bm_simulation_run rejects arpu ≤ 0 with -32602 (Review Focus #4)", async () => {
    const { client, server } = await connectSimulationClient();
    await expect(
      client.callTool({
        name: "bm_simulation_run",
        arguments: {
          cac: 100,
          arpu: 0,
          monthly_churn_rate: 0.05,
          fixed_opex_monthly: 1_000,
          starting_cash: 100_000
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_sensitivity_analysis returns trials, risk pct, percentiles and tornado", async () => {
    const { client, server } = await connectSimulationClient();
    const result = await client.callTool({
      name: "bm_sensitivity_analysis",
      arguments: {
        variable_ranges: { cac: [100, 500], churn: [0.01, 0.3] },
        trials: 50
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.trials).toBe(50);
    expect(sc.insolvency_risk_pct).toBeGreaterThanOrEqual(0);
    expect(sc.insolvency_risk_pct).toBeLessThanOrEqual(100);
    expect((sc.percentiles as { p10: unknown[] }).p10).toHaveLength(36);
    expect(sc.tornado).toHaveLength(2);
    await client.close();
    await server.close();
  });

  it("bm_sensitivity_analysis rejects incomplete ranges with -32602", async () => {
    const { client, server } = await connectSimulationClient();
    await expect(
      client.callTool({
        name: "bm_sensitivity_analysis",
        arguments: { variable_ranges: { cac: [100, 500] } }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_simulation_feedback_loop diagnoses a live session's results", async () => {
    const { client, server } = await connectSimulationClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_simulation_feedback_loop",
      arguments: {
        session_handle: handle,
        results: {
          payback_months: 18,
          monthly_churn_rate: 0.15,
          runway_months: 4
        }
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    expect((sc.diagnostics as { code: string }[]).map((d) => d.code)).toEqual([
      "A",
      "B",
      "C"
    ]);
    await client.close();
    await server.close();
  });

  it("bm_simulation_feedback_loop rejects unknown sessions with 4003", async () => {
    const { client, server } = await connectSimulationClient();
    await expect(
      client.callTool({
        name: "bm_simulation_feedback_loop",
        arguments: {
          session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
          results: {
            payback_months: 18,
            monthly_churn_rate: 0.15,
            runway_months: 4
          }
        }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });
});

describe("carryover: financialSimulatorInput positivity guards (Review Focus #4)", () => {
  it("bm_financial_simulator rejects estimated_cac = 0 with -32602", async () => {
    const { client, server } = await connectSimulationClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_financial_simulator",
        arguments: {
          session_handle: handle,
          pricing_model: "Subscription",
          estimated_cac: 0
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_financial_simulator still accepts churn = 0 (Task 6 Infinity guard stays legal)", async () => {
    const { client, server } = await connectSimulationClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_financial_simulator",
      arguments: {
        session_handle: handle,
        pricing_model: "Subscription",
        estimated_cac: 300,
        estimated_arpu: 100,
        monthly_churn_rate: 0
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.verdict).toBe("CAUTION"); // not a validation error
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// v1.7 NRR — bm_simulation_run 挂载（bm-req-nrr）：
//   nrr_pct = (1 + exp − contr − churn)^window × 100，window = min(12, months)
//   mrr_t = active_t×arpu + active_{t−1}×arpu×(exp − contr)，下界 0（真實現金流）
//   benchmarks_met.nrr = nrr_pct ≥ 110。exp/contr 預設 0 → 向後相容 1.6.1。
// ---------------------------------------------------------------------------

describe("runSimulation NRR (v1.7, bm-req-nrr)", () => {
  it("defaults: nrr_pct = (1−churn)^12×100（36 個月視野 → window 12）", () => {
    const r = runSimulation({ ...BASE_SIM });
    expect(r.nrr_pct).toBeCloseTo(Math.pow(0.95, 12) * 100, 6);
  });

  it("compounds over a shortened window when months < 12", () => {
    const r = runSimulation({ ...BASE_SIM, months: 6 });
    expect(r.nrr_pct).toBeCloseTo(Math.pow(0.95, 6) * 100, 6);
  });

  it("honours monthly_expansion_rate / monthly_contraction_rate", () => {
    const r = runSimulation({
      ...BASE_SIM,
      monthly_expansion_rate: 0.02,
      monthly_contraction_rate: 0.01
    });
    expect(r.nrr_pct).toBeCloseTo(Math.pow(0.96, 12) * 100, 6);
  });

  it("flags benchmarks_met.nrr at ≥ 110（預設 54% → false；高 NRR case → true）", () => {
    const bad = runSimulation({ ...BASE_SIM });
    expect(bad.nrr_pct).toBeLessThan(110);
    expect(bad.unit_economics.benchmarks_met.nrr).toBe(false);
    const good = runSimulation({ ...BASE_SIM, monthly_churn_rate: 0.001, monthly_expansion_rate: 0.03 });
    expect(good.nrr_pct).toBeGreaterThan(110);
    expect(good.unit_economics.benchmarks_met.nrr).toBe(true);
  });

  it("keeps monthly rows identical to the no-rate baseline（向後相容 1.6.1）", () => {
    const a = runSimulation({ ...BASE_SIM });
    const b = runSimulation({ ...BASE_SIM, monthly_expansion_rate: 0, monthly_contraction_rate: 0 });
    expect(b.monthly).toEqual(a.monthly);
  });

  it("expansion revenue raises month-12 cash above the no-expansion baseline", () => {
    const base = runSimulation({ ...BASE_SIM });
    const exp = runSimulation({ ...BASE_SIM, monthly_expansion_rate: 0.02 });
    expect(exp.monthly[11].cash_balance).toBeGreaterThan(base.monthly[11].cash_balance);
  });

  it("clamps mrr at 0 under extreme churn+contraction（MRR 永不為負）", () => {
    const r = runSimulation({ ...BASE_SIM, monthly_churn_rate: 1, monthly_contraction_rate: 1 });
    expect(r.monthly.every((m) => m.mrr >= 0)).toBe(true);
  });

  it("shares the NRR formula with bm_financial_simulator（同 rates → 同值）", () => {
    const sim = runSimulation({ ...BASE_SIM, monthly_expansion_rate: 0.02 });
    const fin = financialSimulator({
      pricing_model: "Subscription",
      estimated_cac: BASE_SIM.cac,
      estimated_arpu: BASE_SIM.arpu,
      monthly_churn_rate: BASE_SIM.monthly_churn_rate,
      monthly_expansion_rate: 0.02
    });
    expect(sim.nrr_pct).toBe(fin.nrr_pct);
  });

  it("bm_simulation_run rejects monthly_contraction_rate < 0 with -32602", async () => {
    const { client, server } = await connectSimulationClient();
    await expect(
      client.callTool({
        name: "bm_simulation_run",
        arguments: { ...BASE_SIM, monthly_contraction_rate: -0.1 }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// v1.8 — bm-req-nrr 修訂（review M1/M4，純新增）：
//   M1 病理輸入 clamp：base = max(0, 1 + exp − contr − churn)，base < 0 → 0%；
//   M4a schema 上限（contr > 1 → -32602）；M4b golden 數值錨定。
// ---------------------------------------------------------------------------

describe("runSimulation NRR clamp + golden (v1.8, M1/M4)", () => {
  it("M1: churn=1 + contraction=1, exp=0 → base −1 clamp 0 → nrr_pct = 0（偶數 window 不再吐假正向留存）", () => {
    const r = runSimulation({
      ...BASE_SIM,
      monthly_churn_rate: 1,
      monthly_contraction_rate: 1,
      monthly_expansion_rate: 0
    });
    expect(r.nrr_pct).toBe(0);
  });

  it("M1: churn=1 alone → nrr_pct = 0", () => {
    const r = runSimulation({ ...BASE_SIM, monthly_churn_rate: 1 });
    expect(r.nrr_pct).toBe(0);
  });

  it("M1: 正常路徑與 v1.7 恆等（base ≥ 0 不受 clamp 影響）", () => {
    const r = runSimulation({ ...BASE_SIM, monthly_churn_rate: 0.05 });
    expect(r.nrr_pct).toBeCloseTo(Math.pow(0.95, 12) * 100, 6);
  });

  it("M4b golden: churn 0.05、exp/contr 預設 → nrr_pct = 54.03600876626366", () => {
    const r = runSimulation({ ...BASE_SIM });
    expect(r.nrr_pct).toBeCloseTo(54.03600876626366, 6);
  });

  it("M4a: bm_simulation_run rejects monthly_contraction_rate > 1 with -32602", async () => {
    const { client, server } = await connectSimulationClient();
    await expect(
      client.callTool({
        name: "bm_simulation_run",
        arguments: { ...BASE_SIM, monthly_contraction_rate: 1.5 }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});

// v1.8 T5 (bm-req-tool-sensitivity): sensitivityInput 曝露 optional seed/base
// ——handler pass-through 到引擎；不給 seed/base 時行為恆等（時間種子、
// 引擎預設 base）。既有 sensitivity 測試群一條未動。
describe("sensitivity seed/base exposure (v1.8 — bm-req-tool-sensitivity)", () => {
  const SENS_ARGS = {
    variable_ranges: { cac: [100, 500], churn: [0.01, 0.3] },
    trials: 50
  };

  it("passes seed through: same seed → identical output, different seed → different output", async () => {
    const { client, server } = await connectSimulationClient();
    const call = async (seed: number) => {
      const result = await client.callTool({
        name: "bm_sensitivity_analysis",
        arguments: { ...SENS_ARGS, seed }
      });
      return result.structuredContent as Record<string, unknown>;
    };
    const a = await call(42);
    const b = await call(42);
    const c = await call(43);
    expect(a.percentiles).toEqual(b.percentiles);
    expect(a.percentiles).not.toEqual(c.percentiles);
    await client.close();
    await server.close();
  });

  it("passes base override through to the engine", async () => {
    // Mirror of the engine-level launch-cohort test: arpu 1 vs opex 50k and
    // starting cash 10k → every trial goes cash-negative → risk 100.
    const { client, server } = await connectSimulationClient();
    const result = await client.callTool({
      name: "bm_sensitivity_analysis",
      arguments: {
        variable_ranges: { cac: [100, 1_000], churn: [0.1, 0.5] },
        trials: 50,
        seed: 3,
        base: {
          arpu: 1,
          fixed_opex_monthly: 50_000,
          starting_cash: 10_000,
          months: 12
        }
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.insolvency_risk_pct).toBe(100);
    await client.close();
    await server.close();
  });

  it("omitting seed/base keeps the legacy behavior (time-seeded, engine-default base)", async () => {
    const { client, server } = await connectSimulationClient();
    const result = await client.callTool({
      name: "bm_sensitivity_analysis",
      arguments: SENS_ARGS
    });
    const sc = result.structuredContent as Record<string, unknown>;
    // Result shape unchanged (back-compat): the four v1.7 keys all present.
    expect(Object.keys(sc).sort()).toEqual(
      ["status", "trials", "insolvency_risk_pct", "percentiles", "tornado"].sort()
    );
    expect(sc.insolvency_risk_pct).toBeGreaterThanOrEqual(0);
    expect(sc.insolvency_risk_pct).toBeLessThanOrEqual(100);
    await client.close();
    await server.close();
  });
});

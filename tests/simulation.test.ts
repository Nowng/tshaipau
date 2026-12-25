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
    name: "bm-orchestrator-server",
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
    // Documented model: launch cohort = floor(1000/100) = 10 customers;
    // churn 0 → lost = 0; new(t) = floor(10/12) = 0 → active stays 10;
    // mrr = 10 × 1 = 10/month.
    // cash(1) = 1000 + 10 − 600 = 410; cash(2) = 410 + 10 − 600 = −180.
    const r = runSimulation({
      cac: 100,
      arpu: 1,
      monthly_churn_rate: 0,
      fixed_opex_monthly: 600,
      starting_cash: 1_000,
      months: 5
    });
    expect(r.monthly[0].cash_balance).toBe(410);
    expect(r.monthly[1].cash_balance).toBe(-180);
    expect(r.first_negative_month).toBe(2);
  });

  it("rolls cash_balance as previous cash + mrr − opex from starting_cash, with mrr = active × arpu", () => {
    const r = runSimulation(BASE_SIM);
    let prev = BASE_SIM.starting_cash;
    for (const row of r.monthly) {
      expect(row.mrr).toBe(row.active_customers * BASE_SIM.arpu);
      expect(row.cash_balance).toBeCloseTo(prev + row.mrr - row.opex, 9);
      prev = row.cash_balance;
    }
  });

  it("applies the documented acquisition rule new = floor(active/12) and churn losses", () => {
    const r = runSimulation({ ...BASE_SIM, monthly_churn_rate: 0.1 });
    // launch cohort = floor(100_000 / 100) = 1000 active customers at month 0
    let active = 1_000;
    for (const row of r.monthly) {
      expect(row.new_customers).toBe(Math.floor(active / 12));
      expect(row.lost_customers).toBe(Math.floor(active * 0.1));
      active = active + row.new_customers - row.lost_customers;
      expect(row.active_customers).toBe(active);
    }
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
    expect(healthy.unit_economics.benchmarks_met).toEqual({
      ltv_cac: true,
      payback: true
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
      payback: false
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
      payback: false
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
    expect(r.unit_economics.benchmarks_met.ltv_cac).toBe(false); // 无限留存需验证
    expect(r.unit_economics.benchmarks_met.payback).toBe(true); // 300/100 = 3 < 12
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
    // opex 50k vs starting cash 10k and arpu 1 → launch cohort (10k/cac ∈
    // [10, 100]) generates at most ~110 mrr — every trial goes cash-negative.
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
    ).toEqual({ ltv_cac: true, payback: true });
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

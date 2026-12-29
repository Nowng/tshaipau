/**
 * tests/cash_percentiles.test.ts — v1.8 T5: Monte Carlo cash percentiles
 * (bm_cash_percentiles; spec: bm-req-cash-percentiles).
 *
 * Engine: cashPercentiles (src/engine/monte_carlo.ts) — pure explicit params
 * (design §5-7): parameters WITH a variable_ranges entry are uniformly
 * sampled per trial (mulberry32); parameters WITHOUT one stay fixed at the
 * explicit baseline value. One runSimulation per trial → per-month cash
 * percentiles (linear interpolation, shared with sensitivityAnalysis);
 * insolvency mirrors sensitivity (any month cash_balance < 0).
 * Tools: bm_cash_percentiles registers right after the simulation family's
 * bm_sensitivity_analysis.
 */
import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { cashPercentiles } from "../src/engine/monte_carlo.js";
import {
  registerSimulationTools,
  registerSimulatorTools
} from "../src/handlers/tools.js";

// Solvent baseline (v1.8 fixture): launch cohort floor(20k × 0.3 / 100) = 60
// customers, monthly new = floor(active/12) ≥ 5 vs churn ≤ 3% → the active
// base grows and MRR covers opex 5000 from month 1 → fixed-parameter runs
// never go insolvent.
const BASE = {
  cac: 100,
  arpu: 100,
  monthly_churn_rate: 0.02,
  fixed_opex_monthly: 5_000,
  starting_cash: 20_000,
  months: 24
};

async function connectCashPercentilesClient(): Promise<{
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

describe("cashPercentiles", () => {
  it("same seed → deep-equal output (deterministic replay)", () => {
    const input = {
      ...BASE,
      variable_ranges: { cac: { low: 50, high: 300 }, churn: { low: 0.01, high: 0.05 } },
      trials: 100
    };
    expect(cashPercentiles(input, 42)).toEqual(cashPercentiles(input, 42));
  });

  it("different seeds → different percentiles (sampling actually varies)", () => {
    const input = { ...BASE, variable_ranges: { churn: { low: 0.01, high: 0.2 } }, trials: 50 };
    expect(cashPercentiles(input, 1)).not.toEqual(cashPercentiles(input, 2));
  });

  it("defaults to 1000 trials", () => {
    const r = cashPercentiles(
      { ...BASE, variable_ranges: { cac: { low: 100, high: 200 } } },
      7
    );
    expect(r.trials).toBe(1_000);
  });

  it("emits one percentile entry per month with p10 ≤ p50 ≤ p90", () => {
    const r = cashPercentiles(
      {
        ...BASE,
        variable_ranges: {
          cac: { low: 50, high: 300 },
          arpu: { low: 50, high: 200 },
          churn: { low: 0.01, high: 0.1 },
          opex: { low: 1_000, high: 10_000 }
        },
        trials: 60
      },
      99
    );
    expect(r.percentiles.p10).toHaveLength(BASE.months);
    expect(r.percentiles.p50).toHaveLength(BASE.months);
    expect(r.percentiles.p90).toHaveLength(BASE.months);
    for (let m = 0; m < BASE.months; m++) {
      expect(r.percentiles.p10[m]).toBeLessThanOrEqual(r.percentiles.p50[m]);
      expect(r.percentiles.p50[m]).toBeLessThanOrEqual(r.percentiles.p90[m]);
    }
  });

  it("reports insolvency_risk_pct within 0..100", () => {
    const r = cashPercentiles(
      { ...BASE, variable_ranges: { churn: { low: 0.01, high: 0.3 } }, trials: 100 },
      1
    );
    expect(r.insolvency_risk_pct).toBeGreaterThanOrEqual(0);
    expect(r.insolvency_risk_pct).toBeLessThanOrEqual(100);
  });

  it("wide churn range → insolvency risk ≥ narrow churn range (sampling takes effect)", () => {
    const narrow = cashPercentiles(
      { ...BASE, variable_ranges: { churn: { low: 0.01, high: 0.03 } }, trials: 200 },
      5
    );
    const wide = cashPercentiles(
      { ...BASE, variable_ranges: { churn: { low: 0.01, high: 0.3 } }, trials: 200 },
      5
    );
    // Baseline churn ≤ 3% keeps the launch cohort growing → never insolvent.
    expect(narrow.insolvency_risk_pct).toBe(0);
    // The wide range includes churn ≥ ~20%, which burns the runway by
    // month ~7 → some trials must go insolvent.
    expect(wide.insolvency_risk_pct).toBeGreaterThan(0);
    expect(wide.insolvency_risk_pct).toBeGreaterThanOrEqual(narrow.insolvency_risk_pct);
  });

  it("parameters without a range stay fixed at the explicit baseline", () => {
    // No ranges at all → every trial runs identical params → the percentile
    // columns collapse onto the single deterministic trajectory.
    const r = cashPercentiles({ ...BASE, trials: 10 }, 11);
    for (let m = 0; m < BASE.months; m++) {
      expect(r.percentiles.p10[m]).toBe(r.percentiles.p50[m]);
      expect(r.percentiles.p50[m]).toBe(r.percentiles.p90[m]);
    }
  });
});

describe("bm_cash_percentiles (MCP round-trip)", () => {
  it("returns status/trials/insolvency_risk_pct/percentiles with monthly arrays", async () => {
    const { client, server } = await connectCashPercentilesClient();
    const result = await client.callTool({
      name: "bm_cash_percentiles",
      arguments: {
        ...BASE,
        variable_ranges: { cac: { low: 50, high: 300 }, churn: { low: 0.01, high: 0.1 } },
        trials: 40,
        seed: 21
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.trials).toBe(40);
    expect(sc.insolvency_risk_pct).toBeGreaterThanOrEqual(0);
    const pct = sc.percentiles as { p10: number[]; p50: number[]; p90: number[] };
    expect(pct.p10).toHaveLength(BASE.months);
    expect(pct.p50).toHaveLength(BASE.months);
    expect(pct.p90).toHaveLength(BASE.months);
    await client.close();
    await server.close();
  });

  it("defaults months=36 / trials=1000 when omitted", async () => {
    const { client, server } = await connectCashPercentilesClient();
    const result = await client.callTool({
      name: "bm_cash_percentiles",
      arguments: {
        cac: 100,
        arpu: 100,
        monthly_churn_rate: 0.02,
        fixed_opex_monthly: 5_000,
        starting_cash: 20_000
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.trials).toBe(1_000);
    const pct = sc.percentiles as { p10: number[] };
    expect(pct.p10).toHaveLength(36);
    await client.close();
    await server.close();
  });

  it("rejects invalid ranges / baseline values with -32602", async () => {
    const { client, server } = await connectCashPercentilesClient();
    const baseArgs = {
      cac: 100,
      arpu: 100,
      monthly_churn_rate: 0.02,
      fixed_opex_monthly: 5_000,
      starting_cash: 20_000
    };
    // Inverted cac range (0 < low < high violated).
    await expect(
      client.callTool({
        name: "bm_cash_percentiles",
        arguments: { ...baseArgs, variable_ranges: { cac: { low: 200, high: 100 } } }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    // Non-positive opex range low.
    await expect(
      client.callTool({
        name: "bm_cash_percentiles",
        arguments: { ...baseArgs, variable_ranges: { opex: { low: -100, high: 50 } } }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    // Churn range beyond 0..1.
    await expect(
      client.callTool({
        name: "bm_cash_percentiles",
        arguments: { ...baseArgs, variable_ranges: { churn: { low: 0.5, high: 1.5 } } }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    // Non-positive baseline cac.
    await expect(
      client.callTool({
        name: "bm_cash_percentiles",
        arguments: { ...baseArgs, cac: 0 }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("accepts the churn boundary range { low: 0, high: 1 }", async () => {
    const { client, server } = await connectCashPercentilesClient();
    const result = await client.callTool({
      name: "bm_cash_percentiles",
      arguments: {
        cac: 100,
        arpu: 100,
        monthly_churn_rate: 0.02,
        fixed_opex_monthly: 5_000,
        starting_cash: 20_000,
        variable_ranges: { churn: { low: 0, high: 1 } },
        trials: 20,
        seed: 8
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    await client.close();
    await server.close();
  });
});
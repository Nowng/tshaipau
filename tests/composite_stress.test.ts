/**
 * tests/composite_stress.test.ts — v1.2 Task 4: composite stress test
 * (bm_composite_stress_test).
 *
 * Engine level: deterministic coefficient table, cross-scenario stacking with
 * the correlation multiplier, caps, score/level math, and zh-TW
 * recommendations for both the quantitative and degraded tiers.
 * Tool level: three-tier financial-param resolution (explicit params →
 * session simulation cache → degraded % statements), session gates (4003),
 * zod validation (-32602), and the stressed cash projection produced via
 * runSimulation with Task 1 waterline semantics.
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  compositeStress,
  vulnerabilityLevel,
  type CompositeStressScenario
} from "../src/engine/composite_stress.js";
import { createSession, getSession } from "../src/engine/session.js";
import { createServer } from "../src/server.js";

const BOGUS_HANDLE = "bmsess_00000000-0000-4000-8000-000000000000";

const BASE_SIM = {
  cac: 100,
  arpu: 50,
  monthly_churn_rate: 0.05,
  fixed_opex_monthly: 1_000,
  starting_cash: 100_000
};

const PRICE_WAR_S3: CompositeStressScenario = {
  scenario_type: "COMPETITOR_PRICE_WAR",
  severity: 3
};
const CHURN_S3: CompositeStressScenario = {
  scenario_type: "CUSTOMER_CHURN_SPIKE",
  severity: 3
};
const FOUR_SEVERE: CompositeStressScenario[] = [
  { scenario_type: "COMPETITOR_PRICE_WAR", severity: 5 },
  { scenario_type: "SUPPLY_CHAIN_SHOCK", severity: 5 },
  { scenario_type: "CUSTOMER_CHURN_SPIKE", severity: 5 },
  { scenario_type: "REGULATORY_RESTRICTION", severity: 5 }
];

const DEGRADE_HINT = "提示：建議先呼叫 bm_simulation_run 執行財務模擬以取得精確數值";

async function connectTestClient(): Promise<{
  client: Client;
  server: ReturnType<typeof createServer>;
}> {
  const server = createServer();
  const client = new Client({ name: "composite-stress-test", version: "0.0.0" });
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
        clientInfo: { name: "composite-stress-test", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { client, server };
}

async function newCanvasHandle(client: Client): Promise<string> {
  const created = await client.callTool({
    name: "bm_canvas_create",
    arguments: { title: "複合壓力測試", industry: "SaaS" }
  });
  return (created.structuredContent as { session_handle: string }).session_handle;
}

function structured(result: unknown): Record<string, unknown> {
  return (result as { structuredContent: Record<string, unknown> }).structuredContent;
}

describe("compositeStress engine — deterministic coefficient math", () => {
  it("stacking two scenarios scores higher than either single scenario", () => {
    const single = compositeStress({ scenarios: [PRICE_WAR_S3] });
    const stacked = compositeStress({ scenarios: [PRICE_WAR_S3, CHURN_S3] });
    // PRICE_WAR sev3: arpu 15×3 = 45 → 13.5; churn 12×3 = 36 (single hit,
    // no correlation) → 0.35×36 = 12.6; total 26.1 → 26 (LOW).
    expect(single.composite_vulnerability_score).toBe(26);
    expect(single.vulnerability_level).toBe("LOW");
    // Stacked: churn hits from both scenarios (36 + 81 = 117, ×1.2 = 140.4
    // → multiplier 2.4 → churn component capped at 100 → 35); arpu 45 →
    // 13.5; total 48.5 → 49 (ELEVATED).
    expect(stacked.composite_vulnerability_score).toBe(49);
    expect(stacked.vulnerability_level).toBe("ELEVATED");
    expect(stacked.composite_vulnerability_score).toBeGreaterThan(
      single.composite_vulnerability_score
    );
  });

  it("correlation multiplier applies only when ≥2 scenarios hit the same metric", () => {
    const churnOnly = compositeStress({ scenarios: [CHURN_S3] });
    // CHURN_SPIKE sev3: CR 15×3 = 45 + CS 12×3 = 36 = 81 churn points
    // (single scenario → no correlation) → 1 + 0.81 = 1.81.
    expect(churnOnly.combined_impact_summary.churn_multiplier).toBe(1.81);
    expect(churnOnly.combined_impact_summary.arpu_reduction_pct).toBe(0);

    const stacked = compositeStress({ scenarios: [PRICE_WAR_S3, CHURN_S3] });
    // Both hit churn: 36 + 81 = 117 × 1.2 = 140.4 → multiplier 2.4 (2dp).
    // Only PRICE_WAR hits arpu (REVENUE_STREAMS min severity 4 does not
    // fire at sev3): arpu reduction 45%.
    expect(stacked.combined_impact_summary.churn_multiplier).toBe(2.4);
    expect(stacked.combined_impact_summary.arpu_reduction_pct).toBe(45);

    const flat = compositeStress({
      scenarios: [PRICE_WAR_S3, CHURN_S3],
      correlation_multiplier: 1
    });
    expect(flat.combined_impact_summary.churn_multiplier).toBe(2.17);
    expect(flat.combined_impact_summary.arpu_reduction_pct).toBe(45);
  });

  it("severity scales the coefficients linearly", () => {
    const low = compositeStress({
      scenarios: [{ scenario_type: "COMPETITOR_PRICE_WAR", severity: 1 }]
    });
    // Only REVENUE_STREAMS fires at sev1: arpu 15×1 = 15 → 0.30×15 = 4.5 → 5.
    expect(low.combined_impact_summary.arpu_reduction_pct).toBe(15);
    expect(low.composite_vulnerability_score).toBe(5);

    const high = compositeStress({
      scenarios: [{ scenario_type: "COMPETITOR_PRICE_WAR", severity: 5 }]
    });
    // arpu 15×5 = 75; churn CR 60 + CS 50 = 110 → multiplier 2.1 →
    // component capped 100 → 35; total 22.5 + 35 = 57.5 → 58.
    expect(high.combined_impact_summary.arpu_reduction_pct).toBe(75);
    expect(high.composite_vulnerability_score).toBe(58);
  });

  it("caps arpu reduction at 100% and the churn multiplier at 5×", () => {
    const fourSevere = compositeStress({ scenarios: FOUR_SEVERE });
    // Raw arpu points 190 × 1.2 = 228 → capped at 100.
    expect(fourSevere.combined_impact_summary.arpu_reduction_pct).toBe(100);
    expect(fourSevere.composite_vulnerability_score).toBe(100);
    expect(fourSevere.vulnerability_level).toBe("CRITICAL");

    const runaway = compositeStress({
      scenarios: [
        { scenario_type: "CUSTOMER_CHURN_SPIKE", severity: 5 },
        { scenario_type: "COMPETITOR_PRICE_WAR", severity: 5 },
        { scenario_type: "REGULATORY_RESTRICTION", severity: 5 }
      ],
      correlation_multiplier: 10
    });
    // Raw churn points 295 × 10 = 2950 → multiplier would be 30.5, capped 5.
    expect(runaway.combined_impact_summary.churn_multiplier).toBe(5);
  });

  it("impacted_blocks follow canonical BLOCK_KEYS order", () => {
    const result = compositeStress({ scenarios: [PRICE_WAR_S3] });
    // PRICE_WAR sev3 fires CUSTOMER_RELATIONSHIPS (idx 3) and
    // REVENUE_STREAMS (idx 4) — canonical order, not fire order.
    expect(result.impacted_blocks).toEqual(["CUSTOMER_RELATIONSHIPS", "REVENUE_STREAMS"]);
  });

  it("vulnerabilityLevel boundaries match the design thresholds", () => {
    expect(vulnerabilityLevel(0)).toBe("LOW");
    expect(vulnerabilityLevel(39)).toBe("LOW");
    expect(vulnerabilityLevel(40)).toBe("ELEVATED");
    expect(vulnerabilityLevel(69)).toBe("ELEVATED");
    expect(vulnerabilityLevel(70)).toBe("HIGH");
    expect(vulnerabilityLevel(89)).toBe("HIGH");
    expect(vulnerabilityLevel(90)).toBe("CRITICAL");
    expect(vulnerabilityLevel(100)).toBe("CRITICAL");
  });

  it("quantitative recommendations cite the waterline month and drop the hint", () => {
    const result = compositeStress({ scenarios: FOUR_SEVERE, financial: BASE_SIM });
    // The 4×sev5 stack drains BASE_SIM cash well inside 36 months, so the
    // narrative must cite a concrete month instead of the "no breach" form.
    expect(result.recommendations[0]).toMatch(/第 \d+ 個月跌破融資預警水位/);
    expect(result.recommendations.join("\n")).not.toContain(DEGRADE_HINT);
    // Boss-review §1 style churn advice for the impacted relationship block.
    expect(result.recommendations.join("\n")).toContain("緩衝 4.54 倍流失率衝擊");
  });

  it("degraded recommendations carry % statements and the bm_simulation_run hint", () => {
    const result = compositeStress({ scenarios: [PRICE_WAR_S3, CHURN_S3] });
    const text = result.recommendations.join("\n");
    expect(text).toContain(DEGRADE_HINT);
    expect(text).toContain("ARPU 預估下降約 45%");
    expect(text).toContain("2.4 倍");
    // No quantitative waterline narrative without a baseline.
    expect(text).not.toMatch(/跌破融資預警水位/);
  });
});

describe("bm_composite_stress_test tool", () => {
  it("explicit financial tier produces the stressed projection", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    const result = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: {
        session_handle: handle,
        scenarios: [PRICE_WAR_S3, CHURN_S3],
        financial: BASE_SIM
      }
    });
    const payload = structured(result);
    expect(payload.status).toBe("SUCCESS");
    expect(payload.financial_param_source).toBe("explicit");
    expect(payload.composite_vulnerability_score).toBe(49);
    expect(payload.vulnerability_level).toBe("ELEVATED");
    const projection = payload.stressed_projection as {
      monthly: unknown[];
      first_negative_month: unknown;
      recommended_fundraising_month: unknown;
      insolvent_at_launch: unknown;
    };
    expect(projection.monthly).toHaveLength(36);
    expect(projection).toHaveProperty("first_negative_month");
    expect(projection).toHaveProperty("recommended_fundraising_month");
    expect(projection).toHaveProperty("insolvent_at_launch");
    await client.close();
    await server.close();
  });

  it("session-cache tier reuses bm_simulation_run params", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    const result = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: { session_handle: handle, scenarios: [PRICE_WAR_S3, CHURN_S3] }
    });
    const payload = structured(result);
    expect(payload.financial_param_source).toBe("session_cache");
    expect(payload.composite_vulnerability_score).toBe(49);
    expect(payload.stressed_projection).toBeDefined();
    await client.close();
    await server.close();
  });

  it("financial:{} does not masquerade as explicit params (v1.2 hygiene)", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    const result = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: {
        session_handle: handle,
        scenarios: [PRICE_WAR_S3, CHURN_S3],
        financial: {}
      }
    });
    const payload = structured(result);
    expect(payload.financial_param_source).toBe("session_cache");
    await client.close();
    await server.close();
  });

  it("degraded tier without cache or explicit params returns % statements", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    const result = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: { session_handle: handle, scenarios: [PRICE_WAR_S3, CHURN_S3] }
    });
    const payload = structured(result);
    expect(payload.financial_param_source).toBe("none");
    expect(payload.stressed_projection).toBeUndefined();
    expect(payload.recommendations).toContain(DEGRADE_HINT);
    await client.close();
    await server.close();
  });

  it("explicit financial params override the cached params", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    const cached = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: { session_handle: handle, scenarios: [PRICE_WAR_S3, CHURN_S3] }
    });
    const explicit = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: {
        session_handle: handle,
        scenarios: [PRICE_WAR_S3, CHURN_S3],
        financial: { ...BASE_SIM, arpu: 1 }
      }
    });
    const cachedPayload = structured(cached);
    const explicitPayload = structured(explicit);
    expect(cachedPayload.financial_param_source).toBe("session_cache");
    expect(explicitPayload.financial_param_source).toBe("explicit");
    expect(explicitPayload).not.toEqual(cachedPayload);
    // arpu 1 collapses revenue: the stressed projection must find a concrete
    // failure month instead of surviving the horizon.
    const projection = explicitPayload.stressed_projection as {
      first_negative_month: number | null;
    };
    expect(typeof projection.first_negative_month).toBe("number");
    await client.close();
    await server.close();
  });

  it("acquisition spend tracks the cac param exactly (per-customer linearity)", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    const scenarios = [PRICE_WAR_S3, CHURN_S3];
    const low = structured(
      await client.callTool({
        name: "bm_composite_stress_test",
        arguments: {
          session_handle: handle,
          scenarios,
          financial: { ...BASE_SIM, cac: 100 }
        }
      })
    );
    const high = structured(
      await client.callTool({
        name: "bm_composite_stress_test",
        arguments: {
          session_handle: handle,
          scenarios,
          financial: { ...BASE_SIM, cac: 200 }
        }
      })
    );
    // A naive "2× CAC doubles acquisition spend" assertion does NOT hold:
    // runSimulation seeds the launch cohort at floor(0.3 × cash / cac), so
    // doubling cac halves the seed and shifts every later month's customer
    // count. The invariant that DOES hold — and is pinned here — is that
    // monthly acquisition spend equals new_customers × cac in every month
    // of both projections (acquisition_cost is exactly linear in cac).
    for (const [payload, cac] of [
      [low, 100],
      [high, 200]
    ] as const) {
      const monthly = (payload.stressed_projection as { monthly: Array<{
        new_customers: number;
        acquisition_cost: number;
      } > }).monthly;
      expect(monthly.length).toBeGreaterThan(0);
      for (const row of monthly) {
        expect(row.acquisition_cost).toBe(row.new_customers * cac);
      }
    }
    await client.close();
    await server.close();
  });

  it("rejects invalid scenario arrays, severity and multiplier with -32602", async () => {
    const { client, server } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    const base = { session_handle: handle };
    const bad = [
      { scenarios: [PRICE_WAR_S3] }, // fewer than 2
      { scenarios: [...FOUR_SEVERE, PRICE_WAR_S3] }, // more than 4
      { scenarios: [{ scenario_type: "COMPETITOR_PRICE_WAR", severity: 0 }, CHURN_S3] },
      { scenarios: [{ scenario_type: "COMPETITOR_PRICE_WAR", severity: 6 }, CHURN_S3] },
      { scenarios: [{ scenario_type: "COMPETITOR_PRICE_WAR", severity: 2.5 }, CHURN_S3] },
      { scenarios: [PRICE_WAR_S3, CHURN_S3], correlation_multiplier: 0 },
      { scenarios: [PRICE_WAR_S3, CHURN_S3], correlation_multiplier: -1.2 }
    ];
    for (const args of bad) {
      await expect(
        client.callTool({ name: "bm_composite_stress_test", arguments: { ...base, ...args } })
      ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    }
    await client.close();
    await server.close();
  });

  it("unknown and expired session handles surface 4003 with cause-split messages (v1.6.1)", async () => {
    const { client, server } = await connectTestClient();
    const errUnknown = await client
      .callTool({
        name: "bm_composite_stress_test",
        arguments: { session_handle: BOGUS_HANDLE, scenarios: [PRICE_WAR_S3, CHURN_S3] }
      })
      .then(
        () => null,
        (e: unknown) => e
      );
    expect(errUnknown).toMatchObject({ code: 4003 });
    expect((errUnknown as Error).message).toContain("Session_Not_Found");

    // Expired session without a canvas: composite has no canvas gate, so
    // the expiry cause wins → Session_Expired (not Session_No_Canvas).
    const handle = createSession();
    getSession(handle)!.createdAt -= 24 * 60 * 60 * 1000 + 1;
    const errExpired = await client
      .callTool({
        name: "bm_composite_stress_test",
        arguments: { session_handle: handle, scenarios: [PRICE_WAR_S3, CHURN_S3] }
      })
      .then(
        () => null,
        (e: unknown) => e
      );
    expect(errExpired).toMatchObject({ code: 4003 });
    expect((errExpired as Error).message).toContain("Session_Expired");
    await client.close();
    await server.close();
  });

  it("accepts a session without a canvas (no canvas gate)", async () => {
    const { client, server } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_composite_stress_test",
      arguments: { session_handle: handle, scenarios: [PRICE_WAR_S3, CHURN_S3] }
    });
    expect(structured(result).status).toBe("SUCCESS");
    await client.close();
    await server.close();
  });
});

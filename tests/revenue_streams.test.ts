/**
 * tests/revenue_streams.test.ts — v1.2 Task 5: composite revenue streams
 * (bm_multi_revenue_simulation) over a shared user pool.
 *
 * Engine level: launch-cohort deduction from starting cash
 * (floor(starting_cash × 0.3 / shared_cac)), shared-pool acquisition
 * floor(pool/12), per-stream independent churn billing, PLATFORM_TAKE_RATE
 * revenue = gmv_per_user_monthly × take_rate × stream base, blended
 * LTV/CAC guards (Task 6 rules, JSON-safe nulls), waterline/insolvency
 * timing, and exact degeneracy to the v1.1 single-stream projection.
 * Schema level: PLATFORM_TAKE_RATE requires gmv + take_rate (-32602 via
 * zod refine), non-empty unique-name streams, months default 36.
 * Tool level: 4003 session gate, -32602 zod validation, session cache
 * writes (union fields), and cache-write failure not breaking the response.
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import {
  ErrorCode,
  InitializeResultSchema
} from "@modelcontextprotocol/sdk/types.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  multiRevenueSimulation,
  type MultiRevenueResult
} from "../src/engine/revenue_streams.js";
import { runSimulation } from "../src/engine/monte_carlo.js";
import { financialSimulator } from "../src/engine/simulator.js";
import { createSession, getSession } from "../src/engine/session.js";
import { registerMultiRevenueTools } from "../src/handlers/tools.js";
import { createServer } from "../src/server.js";
import { multiRevenueInput } from "../src/schema/bm_schemas.js";
import type { SessionState } from "../src/engine/session.js";

const BOGUS_HANDLE = "bmsess_00000000-0000-4000-8000-000000000000";

async function connectTestClient(): Promise<{
  client: Client;
  server: ReturnType<typeof createServer>;
}> {
  const server = createServer();
  const client = new Client({ name: "revenue-streams-test", version: "0.0.0" });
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
        clientInfo: { name: "revenue-streams-test", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { client, server };
}

function structured(result: unknown): Record<string, unknown> {
  return (result as { structuredContent: Record<string, unknown> })
    .structuredContent;
}

// ---------------------------------------------------------------------------
// Engine: multiRevenueSimulation
// ---------------------------------------------------------------------------

describe("multiRevenueSimulation engine — shared user pool", () => {
  it("degenerates exactly to the v1.1 single-stream projection", () => {
    // One subscription stream with shared_cac must reproduce bm_simulation_run
    // month-by-month: same cohort rule, same acquisition rule, same churn
    // rounding order, same cash roll, same waterline scan from t=1.
    const base = runSimulation({
      cac: 100,
      arpu: 50,
      monthly_churn_rate: 0.05,
      fixed_opex_monthly: 1_000,
      starting_cash: 100_000,
      months: 12
    });
    const multi = multiRevenueSimulation({
      starting_cash: 100_000,
      fixed_opex_monthly: 1_000,
      shared_cac: 100,
      months: 12,
      revenue_streams: [
        {
          name: "訂閱",
          stream_type: "SUBSCRIPTION",
          arpu: 50,
          monthly_churn_rate: 0.05
        }
      ]
    });
    expect(multi.first_negative_month).toBe(base.first_negative_month);
    expect(multi.recommended_fundraising_month).toBe(
      base.recommended_fundraising_month
    );
    // Single stream ⇒ stream base ≡ pool base: the breakdown must equal
    // v1.1 MRR at the final month (arpu × post-update active customers).
    expect(multi.revenue_breakdown_final_month["訂閱"]).toBe(
      50 * base.monthly[11].active_customers
    );
    // months=12 ⇒ the dynamic key follows the actual horizon (brief Step 1).
    expect(multi["revenue_breakdown_month_12"]).toEqual(
      multi.revenue_breakdown_final_month
    );
    // Blended metrics at month 12: realized arpu = total revenue / pool.
    expect(multi.blended_metrics.blended_arpu).toBeCloseTo(50, 10);
    expect(multi.blended_metrics.blended_ltv).toBeCloseTo(
      financialSimulator({
        pricing_model: "Subscription",
        estimated_cac: 100,
        estimated_arpu: 50,
        monthly_churn_rate: 0.05
      }).ltv as number,
      6
    );
    expect(multi.blended_metrics.overall_ltv_cac_ratio).toBeCloseTo(10, 6);
  });

  it("bills two streams independently with divergent churn (hand-computed)", () => {
    // Hand-computed model (months = 3):
    //   cohort = floor(100_000 × 0.3 / 100) = 300 → cash(0) = 70_000
    //   poolChurn = (0.05 + 0.1) / 2 = 0.075; opex = 10_000
    //   t=1: N=25, P=325−22=303, S_sub=325−15=310, S_take=325−30=295
    //        rev = 31_000 + 29_500 = 60_500, acq = 2_500 → cash = 118_000
    //   t=2: N=25, P=328−22=306, S_sub=335−15=320, S_take=320−29=291
    //        rev = 61_100 → cash = 166_600
    //   t=3: N=25, P=331−22=309, S_sub=345−16=329, S_take=316−29=287
    //        rev = 32_900 + 28_700 = 61_600 → cash = 215_700
    const result = multiRevenueSimulation({
      starting_cash: 100_000,
      fixed_opex_monthly: 10_000,
      months: 3,
      shared_cac: 100,
      revenue_streams: [
        {
          name: "訂閱",
          stream_type: "SUBSCRIPTION",
          arpu: 100,
          monthly_churn_rate: 0.05
        },
        {
          name: "抽成",
          stream_type: "PLATFORM_TAKE_RATE",
          gmv_per_user_monthly: 1_000,
          take_rate: 0.1,
          monthly_churn_rate: 0.1
        }
      ]
    });
    // Both streams appear, keyed by name, at independently billed values.
    expect(result["revenue_breakdown_month_3"]).toEqual({
      訂閱: 32_900,
      抽成: 28_700
    });
    // Fixed alias always points at the final simulated month.
    expect(result.revenue_breakdown_final_month).toEqual(
      result["revenue_breakdown_month_3"]
    );
    // GMV is take-rate streams only: gmv_per_user × stream base at month 3.
    expect(result.blended_metrics["monthly_gmv_at_month_3"]).toBe(287_000);
    // Blended arpu = final-month total revenue / final pool (61_600 / 309).
    expect(result.blended_metrics.blended_arpu).toBeCloseTo(61_600 / 309, 10);
    // Blended LTV/cac reuse the Task 6 rules on the blended churn (0.075).
    expect(result.blended_metrics.blended_ltv).toBeCloseTo(
      61_600 / 309 / 0.075,
      6
    );
    expect(result.blended_metrics.overall_ltv_cac_ratio).toBeCloseTo(
      61_600 / 309 / 0.075 / 100,
      6
    );
    // Solvent throughout; waterline is 3 × opex = 30_000, cash never dips in.
    expect(result.first_negative_month).toBeNull();
    expect(result.recommended_fundraising_month).toBeNull();
  });

  it("deducts the launch cohort from starting cash for real", () => {
    // cohort = floor(10_000 × 0.3 / 500) = 6 → cash(0) = 7_000.
    // Zero-revenue stream, opex 1_000/month: cash(t) = 7_000 − 1_000·t.
    // Waterline 3_000 first crossed at t=5 (2_000 < 3_000); cash negative at
    // t=8 (−1_000). Without the launch deduction the answers would be 8/11 —
    // the timing pins that the deduction is real and rolls.
    const result = multiRevenueSimulation({
      starting_cash: 10_000,
      fixed_opex_monthly: 1_000,
      months: 8,
      shared_cac: 500,
      revenue_streams: [{ name: "免費", stream_type: "SUBSCRIPTION" }]
    });
    expect(result.recommended_fundraising_month).toBe(5);
    expect(result.first_negative_month).toBe(8);
    expect(result.revenue_breakdown_final_month["免費"]).toBe(0);
    // churn = 0 ⇒ blended LTV/cac are not claimable (JSON-safe nulls).
    expect(result.blended_metrics.blended_ltv).toBeNull();
    expect(result.blended_metrics.overall_ltv_cac_ratio).toBeNull();
  });

  it("flags insolvency in month 1 when opex exceeds post-deduction cash", () => {
    // cohort = floor(5_000 × 0.3 / 100) = 15 → cash(0) = 3_500; at t=1
    // acq = 1 × 100 and opex 4_000 drive cash(1) = −600. Waterline 12_000
    // is crossed at t=1 as well.
    const result = multiRevenueSimulation({
      starting_cash: 5_000,
      fixed_opex_monthly: 4_000,
      months: 2,
      shared_cac: 100,
      revenue_streams: [{ name: "免費", stream_type: "SUBSCRIPTION", arpu: 0 }]
    });
    expect(result.first_negative_month).toBe(1);
    expect(result.recommended_fundraising_month).toBe(1);
  });

  it("runs a free-growth model when shared_cac is missing", () => {
    // No cac ⇒ no paid cohort (floor(cash×0.3/cac) is undefined): pool stays
    // 0, acquisition stays 0, streams bill nothing; only opex drains cash.
    const result = multiRevenueSimulation({
      starting_cash: 10_000,
      fixed_opex_monthly: 1_000,
      months: 2,
      revenue_streams: [
        {
          name: "訂閱",
          stream_type: "SUBSCRIPTION",
          arpu: 100,
          monthly_churn_rate: 0.05
        }
      ]
    });
    expect(result.revenue_breakdown_final_month["訂閱"]).toBe(0);
    expect(result.blended_metrics.blended_arpu).toBe(0);
    expect(result.blended_metrics["monthly_gmv_at_month_2"]).toBe(0);
    // No cac ⇒ the LTV/CAC ratio is not claimable.
    expect(result.blended_metrics.overall_ltv_cac_ratio).toBeNull();
    expect(result.first_negative_month).toBeNull();
    expect(result.recommended_fundraising_month).toBeNull();
  });

  it("defaults the projection horizon to 36 months", () => {
    const result = multiRevenueSimulation({
      starting_cash: 10_000,
      fixed_opex_monthly: 100,
      shared_cac: 500,
      revenue_streams: [{ name: "免費", stream_type: "SUBSCRIPTION" }]
    });
    expect(result["revenue_breakdown_month_36"]).toEqual(
      result.revenue_breakdown_final_month
    );
  });

  it("throws on months < 1 for direct callers (schema-guarded via MCP)", () => {
    expect(() =>
      multiRevenueSimulation({
        starting_cash: 10_000,
        fixed_opex_monthly: 100,
        shared_cac: 500,
        months: 0,
        revenue_streams: [{ name: "訂閱", stream_type: "SUBSCRIPTION" }]
      })
    ).toThrow(/months/);
  });

  it("throws on an empty revenue_streams for direct callers (schema-guarded via MCP)", () => {
    expect(() =>
      multiRevenueSimulation({
        starting_cash: 10_000,
        fixed_opex_monthly: 100,
        shared_cac: 500,
        revenue_streams: []
      })
    ).toThrow(/revenue_streams/);
  });
});

// ---------------------------------------------------------------------------
// Schema: multiRevenueInput
// ---------------------------------------------------------------------------

describe("multiRevenueInput schema — composite stream validation", () => {
  const base = {
    session_handle: "bmsess_test",
    starting_cash: 100_000,
    fixed_opex_monthly: 1_000
  };

  it("requires gmv_per_user_monthly and take_rate on PLATFORM_TAKE_RATE", () => {
    const complete = {
      name: "抽成",
      stream_type: "PLATFORM_TAKE_RATE",
      gmv_per_user_monthly: 1_000,
      take_rate: 0.15
    };
    expect(
      multiRevenueInput.safeParse({
        ...base,
        revenue_streams: [complete]
      }).success
    ).toBe(true);
    for (const partial of [
      { name: "抽成", stream_type: "PLATFORM_TAKE_RATE", arpu: 5 },
      {
        name: "抽成",
        stream_type: "PLATFORM_TAKE_RATE",
        gmv_per_user_monthly: 1_000
      },
      { name: "抽成", stream_type: "PLATFORM_TAKE_RATE", take_rate: 0.15 }
    ]) {
      expect(
        multiRevenueInput.safeParse({
          ...base,
          revenue_streams: [partial]
        }).success
      ).toBe(false);
    }
    // Non-take-rate streams do not require gmv fields.
    expect(
      multiRevenueInput.safeParse({
        ...base,
        revenue_streams: [{ name: "訂閱", stream_type: "SUBSCRIPTION" }]
      }).success
    ).toBe(true);
  });

  it("rejects empty stream lists and duplicate stream names", () => {
    expect(
      multiRevenueInput.safeParse({ ...base, revenue_streams: [] }).success
    ).toBe(false);
    expect(
      multiRevenueInput.safeParse({
        ...base,
        revenue_streams: [
          { name: "訂閱", stream_type: "SUBSCRIPTION" },
          { name: "訂閱", stream_type: "ADD_ON" }
        ]
      }).success
    ).toBe(false);
  });

  it("defaults months to 36 and enforces the 1..1200 horizon", () => {
    const streams = [{ name: "訂閱", stream_type: "SUBSCRIPTION" }];
    const parsed = multiRevenueInput.safeParse({
      ...base,
      revenue_streams: streams
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.months).toBe(36);
    }
    for (const months of [0, 1201]) {
      expect(
        multiRevenueInput.safeParse({
          ...base,
          months,
          revenue_streams: streams
        }).success
      ).toBe(false);
    }
    for (const months of [1, 1200]) {
      expect(
        multiRevenueInput.safeParse({
          ...base,
          months,
          revenue_streams: streams
        }).success
      ).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Tool: bm_multi_revenue_simulation
// ---------------------------------------------------------------------------

describe("bm_multi_revenue_simulation tool — wiring and session gates", () => {
  const validArgs = {
    starting_cash: 100_000,
    fixed_opex_monthly: 1_000,
    shared_cac: 500,
    revenue_streams: [
      {
        name: "訂閱",
        stream_type: "SUBSCRIPTION",
        arpu: 50,
        monthly_churn_rate: 0.05
      }
    ]
  };

  it("returns the ratified composite-revenue payload", async () => {
    const { client, server } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_multi_revenue_simulation",
      arguments: { session_handle: handle, ...validArgs }
    });
    const payload = structured(result);
    expect(payload.status).toBe("SUCCESS");
    expect(payload.session_handle).toBe(handle);
    // Dynamic month key follows the actual (defaulted) horizon; the fixed
    // alias points at the same final-month breakdown.
    expect(payload["revenue_breakdown_month_36"]).toEqual(
      payload.revenue_breakdown_final_month
    );
    expect(payload.first_negative_month).toBeNull();
    // Cash opens at 70_000 (100_000 − 60 × 500 cohort spend) and stream
    // revenue offsets opex + acquisition once the pool passes ~70 users, so
    // the 3 × opex waterline (3_000) is never approached: no fundraising
    // month (T1 convention — null when solvent throughout).
    expect(payload.recommended_fundraising_month).toBeNull();
    await server.close();
  });

  it("caches the composite params and result on the session", async () => {
    const { client, server } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_multi_revenue_simulation",
      arguments: { session_handle: handle, ...validArgs }
    });
    const payload = structured(result);
    const session = getSession(handle);
    expect(session).toBeDefined();
    expect(session?.last_simulation_params).toEqual({
      starting_cash: 100_000,
      fixed_opex_monthly: 1_000,
      shared_cac: 500,
      revenue_streams: validArgs.revenue_streams,
      months: 36
    });
    const { status: _status, session_handle: _handle, ...expectedResult } =
      payload as Record<string, unknown>;
    expect(session?.last_simulation_result).toEqual(expectedResult);
    await server.close();
  });

  it("surfaces 4003 for an unknown session handle", async () => {
    const { client, server } = await connectTestClient();
    await expect(
      client.callTool({
        name: "bm_multi_revenue_simulation",
        arguments: { session_handle: BOGUS_HANDLE, ...validArgs }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await server.close();
  });

  it("rejects invalid stream definitions with -32602", async () => {
    const { client, server } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_multi_revenue_simulation",
        arguments: {
          session_handle: handle,
          ...validArgs,
          revenue_streams: [
            { name: "抽成", stream_type: "PLATFORM_TAKE_RATE", arpu: 5 }
          ]
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await expect(
      client.callTool({
        name: "bm_multi_revenue_simulation",
        arguments: { session_handle: handle, ...validArgs, revenue_streams: [] }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await server.close();
  });

  it("keeps the composite result even when the session cache write fails", async () => {
    // The cache write is best-effort (v1.2 Task 5 brief): a throwing session
    // store must not break the tool response.
    const fakeSession = {
      handle: "bmsess_fake",
      createdAt: Date.now(),
      canvas: null
    } as SessionState;
    Object.defineProperty(fakeSession, "last_simulation_params", {
      configurable: true,
      set() {
        throw new Error("cache write boom");
      }
    });
    Object.defineProperty(fakeSession, "last_simulation_result", {
      configurable: true,
      set() {
        throw new Error("cache write boom");
      }
    });
    const server = new McpServer({
      name: "revenue-streams-cache-test",
      version: "0.0.0"
    });
    registerMultiRevenueTools(server, {
      getSession: () => fakeSession,
      touchSession: () => {}
    });
    const client = new Client({
      name: "revenue-streams-cache-test",
      version: "0.0.0"
    });
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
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
          clientInfo: { name: "revenue-streams-cache-test", version: "0.0.0" }
        }
      },
      InitializeResultSchema
    );
    const result = await client.callTool({
      name: "bm_multi_revenue_simulation",
      arguments: { session_handle: fakeSession.handle, ...validArgs }
    });
    expect(structured(result).status).toBe("SUCCESS");
    await server.close();
  });
});

// Type-level smoke: the result shape stays structurally usable.
type _ResultShapeCheck = MultiRevenueResult["revenue_breakdown_final_month"];

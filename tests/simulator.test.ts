import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { financialSimulator } from "../src/engine/simulator.js";
import { createSession } from "../src/engine/session.js";
import { registerSimulatorTools } from "../src/handlers/tools.js";

const BASE = { pricing_model: "Subscription" as const };

// ---------------------------------------------------------------------------
// Engine: financialSimulator — unit economics per 財務機制 §二
// ---------------------------------------------------------------------------

describe("financialSimulator", () => {
  it("arpu=100, churn=0.05, cac=300 → LTV=2000, ratio≈6.67, HEALTHY", () => {
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      monthly_churn_rate: 0.05,
      estimated_cac: 300
    });
    expect(r.ltv).toBe(2000);
    expect(r.ltv_cac_ratio).toBeCloseTo(6.67, 2);
    expect(r.payback_months).toBe(3);
    expect(r.verdict).toBe("HEALTHY");
    // GM=1.0 assumption must be documented in notes.
    expect(r.notes.join("|")).toContain("1.0");
  });

  it("cac=2500 → ratio 0.8 → UNHEALTHY", () => {
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      monthly_churn_rate: 0.05,
      estimated_cac: 2500
    });
    expect(r.ltv).toBe(2000);
    expect(r.ltv_cac_ratio).toBeCloseTo(0.8, 5);
    expect(r.verdict).toBe("UNHEALTHY");
  });

  it("churn=0 → LTV Infinity guard: CAUTION verdict with 無限留存需驗證 note", () => {
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      monthly_churn_rate: 0,
      estimated_cac: 300
    });
    expect(r.ltv).toBe(Infinity);
    expect(r.verdict).toBe("CAUTION");
    expect(r.notes.join("|")).toContain("無限留存需驗證");
  });

  it("missing arpu → null fields and INSUFFICIENT_DATA", () => {
    const r = financialSimulator({
      ...BASE,
      monthly_churn_rate: 0.05,
      estimated_cac: 300
    });
    expect(r.ltv).toBeNull();
    expect(r.ltv_cac_ratio).toBeNull();
    expect(r.payback_months).toBeNull();
    expect(r.verdict).toBe("INSUFFICIENT_DATA");
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it("missing cac → null fields and INSUFFICIENT_DATA", () => {
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      monthly_churn_rate: 0.05
    });
    expect(r.ltv).toBeNull();
    expect(r.ltv_cac_ratio).toBeNull();
    expect(r.payback_months).toBeNull();
    expect(r.verdict).toBe("INSUFFICIENT_DATA");
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it("missing churn → INSUFFICIENT_DATA (LTV undefined without churn)", () => {
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      estimated_cac: 300
    });
    expect(r.ltv).toBeNull();
    expect(r.verdict).toBe("INSUFFICIENT_DATA");
  });

  it("payback=30 months downgrades a ratio-healthy case away from HEALTHY", () => {
    // LTV = 100×1.0/0.01 = 10000; ratio = 10000/3000 ≈ 3.33 ≥ 3.0,
    // but payback = 3000/100 = 30 months ≥ 12 → must NOT be HEALTHY.
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      monthly_churn_rate: 0.01,
      estimated_cac: 3000
    });
    expect(r.payback_months).toBe(30);
    expect(r.verdict).not.toBe("HEALTHY");
    expect(r.verdict).toBe("CAUTION");
    expect(r.notes.join("|")).toContain("12");
  });

  it("ratio between 1.0 and 3.0 → CAUTION", () => {
    const r = financialSimulator({
      ...BASE,
      estimated_arpu: 100,
      monthly_churn_rate: 0.05,
      estimated_cac: 1000
    });
    expect(r.ltv_cac_ratio).toBeCloseTo(2.0, 5);
    expect(r.verdict).toBe("CAUTION");
  });
});

// ---------------------------------------------------------------------------
// Tool: MCP round trip through registerSimulatorTools
// ---------------------------------------------------------------------------

describe("bm_financial_simulator tool (MCP round trips)", () => {
  async function connectTestClient() {
    const server = new McpServer({ name: "tshaipau", version: "1.0.0" });
    registerSimulatorTools(server);
    const client = new Client({ name: "test-client", version: "0.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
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
    return { server, client };
  }

  it("is discoverable in tools/list", async () => {
    const { server, client } = await connectTestClient();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain("bm_financial_simulator");
    await client.close();
    await server.close();
  });

  it("happy path with a live session returns HEALTHY verdict", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_financial_simulator",
      arguments: {
        session_handle: handle,
        pricing_model: "Subscription",
        estimated_arpu: 100,
        monthly_churn_rate: 0.05,
        estimated_cac: 300
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    expect(sc.pricing_model).toBe("Subscription");
    expect(sc.verdict).toBe("HEALTHY");
    expect(sc.ltv).toBe(2000);
    await client.close();
    await server.close();
  });

  it("unknown session handle surfaces 4003", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({
        name: "bm_financial_simulator",
        arguments: {
          session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
          pricing_model: "Subscription"
        }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("invalid pricing_model surfaces -32602", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_financial_simulator",
        arguments: { session_handle: handle, pricing_model: "Flat-Rate" }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// v1.7 NRR — bm_financial_simulator 挂载（bm-req-nrr）：
//   nrr_pct = (1 + monthly_expansion_rate − monthly_contraction_rate − churn)^window × 100
//   financialSimulator 无月份视野 → window 固定 12（月度口径）。
//   健康带 ≥ 110%（财务机制 §二.4：110–120% 为健康区间下缘）。
// ---------------------------------------------------------------------------

describe("financialSimulator NRR (v1.7, bm-req-nrr)", () => {
  const NRR_BASE = { ...BASE, estimated_cac: 300, estimated_arpu: 100 };

  it("defaults: nrr_pct = (1−churn)^12×100（exp/contr 預設 0）", () => {
    const r = financialSimulator({ ...NRR_BASE, monthly_churn_rate: 0.05 });
    expect(r.nrr_pct).toBeCloseTo(Math.pow(0.95, 12) * 100, 6);
  });

  it("honours monthly_expansion_rate / monthly_contraction_rate", () => {
    const r = financialSimulator({
      ...NRR_BASE,
      monthly_churn_rate: 0.05,
      monthly_expansion_rate: 0.02,
      monthly_contraction_rate: 0.01
    });
    expect(r.nrr_pct).toBeCloseTo(Math.pow(0.96, 12) * 100, 6);
  });

  it("nrr_pct is null on INSUFFICIENT_DATA", () => {
    const r = financialSimulator({ ...BASE });
    expect(r.verdict).toBe("INSUFFICIENT_DATA");
    expect(r.nrr_pct).toBeNull();
  });

  it("computes nrr_pct even in the churn=0 guard branch", () => {
    const r = financialSimulator({
      ...NRR_BASE,
      monthly_churn_rate: 0,
      monthly_expansion_rate: 0.01
    });
    expect(r.verdict).toBe("CAUTION");
    expect(r.nrr_pct).toBeCloseTo(Math.pow(1.01, 12) * 100, 6);
  });

  it("notes document the 110–120% healthy band and default rates", () => {
    const r = financialSimulator({ ...NRR_BASE, monthly_churn_rate: 0.05 });
    const joined = r.notes.join(" | ");
    expect(joined).toContain("110");
    expect(joined).toContain("120");
  });

  it("verdict is unchanged by NRR（高 NRR 但 LTV/CAC < 1 仍 UNHEALTHY）", () => {
    const r = financialSimulator({
      ...NRR_BASE,
      estimated_cac: 150000, // ltv = 100/0.001 = 100000 → ratio ≈ 0.667 < 1
      monthly_churn_rate: 0.001,
      monthly_expansion_rate: 0.03
    });
    expect(r.verdict).toBe("UNHEALTHY");
    expect(r.nrr_pct!).toBeGreaterThan(110);
  });

  it("rejects monthly_expansion_rate > 1 with -32602 at the MCP schema boundary", async () => {
    const server = new McpServer({ name: "tshaipau", version: "1.0.0" });
    registerSimulatorTools(server);
    const client = new Client({ name: "test-client", version: "0.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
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
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_financial_simulator",
        arguments: {
          session_handle: handle,
          pricing_model: "Subscription",
          monthly_expansion_rate: 1.5
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  // v1.8 — bm-req-nrr 修訂（review M1/M4，純新增）
  it("v1.8 M1: churn=1 + contraction=1 → nrr_pct = 0（base clamp，不再是 +100 假正向）", () => {
    const r = financialSimulator({
      ...NRR_BASE,
      monthly_churn_rate: 1,
      monthly_contraction_rate: 1
    });
    expect(r.nrr_pct).toBe(0);
  });

  it("v1.8 M4b golden: churn 0.05、預設 rates → nrr_pct = 54.03600876626366", () => {
    const r = financialSimulator({ ...NRR_BASE, monthly_churn_rate: 0.05 });
    expect(r.nrr_pct).toBeCloseTo(54.03600876626366, 6);
  });
});
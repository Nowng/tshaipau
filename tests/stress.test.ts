import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { stressTest } from "../src/engine/stress.js";
import { createSession } from "../src/engine/session.js";
import { registerSimulatorTools } from "../src/handlers/tools.js";
import { BLOCK_KEYS, SCENARIO_TYPES } from "../src/schema/bm_schemas.js";

// ---------------------------------------------------------------------------
// Engine: stressTest — 6 scenarios, block-keyed shocks scaled by severity
// ---------------------------------------------------------------------------

describe("stressTest", () => {
  it("returns shocks referencing valid block keys for all 6 scenario types", () => {
    for (const scenario of SCENARIO_TYPES) {
      const result = stressTest(scenario);
      expect(result.scenario_name.trim().length, scenario).toBeGreaterThan(0);
      expect(result.shocks.length, scenario).toBeGreaterThan(0);
      for (const shock of result.shocks) {
        expect(
          BLOCK_KEYS,
          `${scenario}: invalid block_key ${shock.block_key}`
        ).toContain(shock.block_key);
        expect(shock.effect.trim().length, `${scenario}/${shock.block_key}`).toBeGreaterThan(0);
      }
      expect(result.survival_advice.length, scenario).toBeGreaterThan(0);
      for (const advice of result.survival_advice) {
        expect(advice.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("severity 5 produces at least as many shocks as severity 1 for every scenario", () => {
    for (const scenario of SCENARIO_TYPES) {
      const low = stressTest(scenario, 1);
      const high = stressTest(scenario, 5);
      expect(high.shocks.length, scenario).toBeGreaterThanOrEqual(low.shocks.length);
      expect(high.shocks.length, scenario).toBeGreaterThan(0);
    }
  });

  it("defaults to severity 3 when severity is omitted", () => {
    for (const scenario of SCENARIO_TYPES) {
      expect(stressTest(scenario)).toEqual(stressTest(scenario, 3));
    }
  });

  it("scales shock effects with severity (severity-1 and severity-5 effects differ)", () => {
    for (const scenario of SCENARIO_TYPES) {
      const low = stressTest(scenario, 1);
      const high = stressTest(scenario, 5);
      const lowEffects = low.shocks.map((s) => s.effect).join("|");
      const highEffects = high.shocks.map((s) => s.effect).join("|");
      expect(highEffects, scenario).not.toBe(lowEffects);
      // Effects embed a severity-scaled magnitude.
      expect(/\d/.test(highEffects), scenario).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Tool: MCP round trip through registerSimulatorTools
// ---------------------------------------------------------------------------

describe("bm_scenario_stress_test tool (MCP round trips)", () => {
  async function connectTestClient() {
    const server = new McpServer({ name: "bm-orchestrator-server", version: "1.0.0" });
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
    expect(tools.map((t) => t.name)).toContain("bm_scenario_stress_test");
    await client.close();
    await server.close();
  });

  it("happy path with a live session returns scenario shocks and advice", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_scenario_stress_test",
      arguments: { session_handle: handle, scenario_type: "SUPPLY_CHAIN_SHOCK", severity: 4 }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    expect(sc.scenario_type).toBe("SUPPLY_CHAIN_SHOCK");
    expect(sc.severity).toBe(4);
    expect((sc.scenario_name as string).trim().length).toBeGreaterThan(0);
    const shocks = sc.shocks as { block_key: string; effect: string }[];
    expect(shocks.length).toBeGreaterThan(0);
    for (const shock of shocks) {
      expect(BLOCK_KEYS).toContain(shock.block_key);
      expect(shock.effect.trim().length).toBeGreaterThan(0);
    }
    expect((sc.survival_advice as string[]).length).toBeGreaterThan(0);
    await client.close();
    await server.close();
  });

  it("unknown session handle surfaces 4003", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({
        name: "bm_scenario_stress_test",
        arguments: {
          session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
          scenario_type: "COMPETITOR_PRICE_WAR"
        }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("scenario_type outside the 6-value enum (incl. legacy CamelCase names) surfaces -32602", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    // "Cost_Explosion" is the pre-2026-12-25 legacy CamelCase name, not in the pinned UPPER_SNAKE enum.
    await expect(
      client.callTool({
        name: "bm_scenario_stress_test",
        arguments: { session_handle: handle, scenario_type: "Cost_Explosion" }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});
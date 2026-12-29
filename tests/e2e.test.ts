/**
 * tests/e2e.test.ts — Task 9: whole-server end-to-end verification.
 *
 * Drives createServer() through an in-process MCP client (SDK Client +
 * InMemoryTransport) and asserts:
 *   1. tools/list exposes exactly the 25 tools of the plan (13 + Task 2's
 *      bm_pattern_neighbors + v1.1 Task 3's bm_canvas_render + v1.1 Task 4's
 *      bm_report_generate / bm_report_finalize + v1.2 Task 2's
 *      bm_canvas_snapshot / bm_canvas_rollback + v1.2 Task 4's
 *      bm_composite_stress_test + v1.2 Task 5's
 *      bm_multi_revenue_simulation + v1.2 Task 6's
 *      bm_pitch_deck_generate + v1.8 T3/T4's bm_vpc_update_block /
 *      bm_vpc_render + v1.8 T5's bm_cash_percentiles);
 *   2. prompts/list exposes the 4 prompts (3 SOP prompts + Task 4's
 *      bm_pattern_browse index);
 *   3. bm_canvas_create → bm_canvas_update_block round-trips;
 *   4. bad params surface JSON-RPC -32602; unknown sessions surface 4003
 *      with "Session_Not_Found" — v1.6.1 splits 4003 messages by cause
 *      (Spec §五);
 *   5. carry-over guards from the Task 7 review: sensitivity range
 *      validation (I-2), months/trials caps (M-4), negative payback (M-3)
 *      all surface -32602.
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createServer } from "../src/server.js";

const EXPECTED_TOOLS = [
  "bm_canvas_create",
  "bm_canvas_update_block",
  "bm_canvas_snapshot",
  "bm_canvas_rollback",
  "bm_pattern_search",
  "bm_pattern_neighbors",
  "bm_pattern_recombine",
  "bm_decoupling_analysis",
  "bm_epicenter_ideation",
  "bm_scenario_stress_test",
  "bm_financial_simulator",
  "bm_simulation_run",
  "bm_sensitivity_analysis",
  "bm_cash_percentiles",
  "bm_simulation_feedback_loop",
  "bm_hypothesis_matrix",
  "bm_storyboard_narrative",
  "bm_canvas_render",
  "bm_vpc_update_block",
  "bm_vpc_render",
  "bm_report_generate",
  "bm_report_finalize",
  "bm_composite_stress_test",
  "bm_multi_revenue_simulation",
  "bm_pitch_deck_generate"
];

const EXPECTED_PROMPTS = [
  "bm_workshop_facilitator",
  "bm_disruption_audit",
  "bm_pivot_strategy",
  "bm_pattern_browse"
];

const BOGUS_HANDLE = "bmsess_00000000-0000-4000-8000-000000000000";

const BASE_SIM = {
  cac: 100,
  arpu: 50,
  monthly_churn_rate: 0.05,
  fixed_opex_monthly: 1_000,
  starting_cash: 100_000
};

const VALID_RANGES = { cac: [100, 200], churn: [0.01, 0.1] };

async function connectE2eClient(): Promise<{ client: Client; server: ReturnType<typeof createServer> }> {
  const server = createServer();
  const client = new Client({ name: "e2e-client", version: "0.0.0" });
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
        clientInfo: { name: "e2e-client", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { client, server };
}

describe("e2e: full server wiring (Task 9)", () => {
  it("tools/list contains exactly the 25 planned tools", async () => {
    const { server, client } = await connectE2eClient();
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toHaveLength(25);
    // Unsorted comparison pins the exact set AND the registration order.
    expect(names).toEqual(EXPECTED_TOOLS);
    // Explicit adjacency (M2): bm_pattern_neighbors is declared right after
    // bm_pattern_search, matching registerPatternTools' registration order.
    expect(names.indexOf("bm_pattern_neighbors")).toBe(names.indexOf("bm_pattern_search") + 1);
    await client.close();
    await server.close();
  });

  it("prompts/list contains the 4 prompts (3 SOP + pattern browse)", async () => {
    const { server, client } = await connectE2eClient();
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual([...EXPECTED_PROMPTS].sort());
    await client.close();
    await server.close();
  });

  it("bm_canvas_create → bm_canvas_update_block round-trips", async () => {
    const { server, client } = await connectE2eClient();
    // No initial_value_proposition seed: a seeded VP carries no link, so
    // strict Rule 1 (VP → CS link audit) would 4001 on any later mutation.
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "E2E", industry: "test" }
    });
    const createdStructured = created.structuredContent as {
      session_handle: string;
      status: string;
    };
    expect(createdStructured.status).toBe("CREATED");

    const updated = await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: createdStructured.session_handle,
        block_name: "CUSTOMER_SEGMENTS",
        action: "ADD",
        items: [{ text: "早期採用者" }]
      }
    });
    const updatedStructured = updated.structuredContent as {
      status: string;
      items: unknown[];
    };
    expect(updatedStructured.status).toBe("UPDATED");
    expect(updatedStructured.items).toHaveLength(1);
    await client.close();
    await server.close();
  });

  it("bad params surface JSON-RPC -32602", async () => {
    const { server, client } = await connectE2eClient();
    await expect(
      client.callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: BOGUS_HANDLE,
          block_name: "CS",
          action: "ADD",
          items: [{ text: "x" }]
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await expect(
      client.callTool({
        name: "bm_pattern_recombine",
        arguments: { session_handle: BOGUS_HANDLE, base_pattern_ids: ["only-one"] }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("unknown session surfaces 4003 Session_Not_Found (v1.6.1 cause-split)", async () => {
    const { server, client } = await connectE2eClient();
    const err = await client
      .callTool({
        name: "bm_pattern_recombine",
        arguments: { session_handle: BOGUS_HANDLE, base_pattern_ids: ["a", "b"] }
      })
      .then(
        () => null,
        (e: unknown) => e
      );
    expect(err).toMatchObject({ code: 4003 });
    expect((err as Error).message).toContain("Session_Not_Found");
    await client.close();
    await server.close();
  });

  it("bm_sensitivity_analysis rejects inverted/negative ranges with -32602 (carry-over I-2)", async () => {
    const { server, client } = await connectE2eClient();
    await expect(
      client.callTool({
        name: "bm_sensitivity_analysis",
        arguments: {
          variable_ranges: { cac: [200, 100], churn: VALID_RANGES.churn },
          trials: 20
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await expect(
      client.callTool({
        name: "bm_sensitivity_analysis",
        arguments: {
          variable_ranges: { cac: [-100, 200], churn: VALID_RANGES.churn },
          trials: 20
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    // A valid range still runs end to end.
    const ok = await client.callTool({
      name: "bm_sensitivity_analysis",
      arguments: { variable_ranges: VALID_RANGES, trials: 20 }
    });
    expect((ok.structuredContent as { status: string }).status).toBe("SUCCESS");
    await client.close();
    await server.close();
  });

  it("bm_simulation_run rejects months > 1200 with -32602 (carry-over M-4)", async () => {
    const { server, client } = await connectE2eClient();
    await expect(
      client.callTool({
        name: "bm_simulation_run",
        arguments: { ...BASE_SIM, months: 1201 }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_sensitivity_analysis rejects trials > 100000 with -32602 (carry-over M-4)", async () => {
    const { server, client } = await connectE2eClient();
    await expect(
      client.callTool({
        name: "bm_sensitivity_analysis",
        arguments: { variable_ranges: VALID_RANGES, trials: 100_001 }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_simulation_feedback_loop rejects negative payback_months with -32602 (carry-over M-3)", async () => {
    const { server, client } = await connectE2eClient();
    await expect(
      client.callTool({
        name: "bm_simulation_feedback_loop",
        arguments: {
          session_handle: BOGUS_HANDLE,
          results: { payback_months: -1, monthly_churn_rate: 0.15, runway_months: 4 }
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});

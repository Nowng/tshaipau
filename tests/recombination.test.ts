import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  decouplingAnalysis,
  epicenterIdeation,
  recombine,
  resolveBasePatterns
} from "../src/engine/recombination.js";
import { loadGassmann55, loadPatterns } from "../src/engine/pattern_db.js";
import { ToolError } from "../src/engine/errors.js";
import { createSession } from "../src/engine/session.js";
import { registerRecombinationTools } from "../src/handlers/tools.js";
import { BLOCK_KEYS, EPICENTERS } from "../src/schema/bm_schemas.js";

function expectToolError(code: 4001 | 4002 | 4003, fn: () => unknown): ToolError {
  let caught: unknown;
  try {
    fn();
  } catch (e) {
    caught = e;
  }
  expect(caught, "expected a ToolError to be thrown").toBeInstanceOf(ToolError);
  expect((caught as ToolError).code).toBe(code);
  return caught as ToolError;
}

/** All 21 pattern ids (model_id_name) from the KB, for membership checks. */
const KB_IDS = loadPatterns().map((p) => p.model_id_name);
/** All 55 pat ids from gassmann55.json — epicenter pattern_refs must be real PAT ids (Task 3). */
const GASSMANN_IDS = loadGassmann55().map((p) => p.pat_id);

// ---------------------------------------------------------------------------
// Engine: recombine — Gassmann 90% recombination of 2-3 patterns
// ---------------------------------------------------------------------------

describe("recombine", () => {
  it("combines 2 valid patterns: name names both, sources list both ids", () => {
    const patterns = loadPatterns();
    const result = recombine([patterns[0], patterns[1]]);
    expect(result.combined_model.name).toContain(patterns[0].model_id_name);
    expect(result.combined_model.name).toContain(patterns[1].model_id_name);
    expect(result.combined_model.sources).toEqual([
      patterns[0].model_id_name,
      patterns[1].model_id_name
    ]);
    expect(result.combined_model.core_logic.trim().length).toBeGreaterThan(0);
    expect(result.combined_model.mcp_prompt_trigger.trim().length).toBeGreaterThan(0);
    expect(result.hypotheses.length).toBeGreaterThanOrEqual(1);
    for (const h of result.hypotheses) {
      expect(h.trim().length).toBeGreaterThan(0);
    }
  });

  it("combines 3 patterns: name names all three", () => {
    const patterns = loadPatterns();
    const result = recombine([patterns[0], patterns[1], patterns[2]]);
    for (const p of patterns.slice(0, 3)) {
      expect(result.combined_model.name).toContain(p.model_id_name);
    }
    expect(result.combined_model.sources).toHaveLength(3);
  });

  it("rejects 1 pattern with ToolError 4002", () => {
    expectToolError(4002, () => recombine(loadPatterns().slice(0, 1)));
  });

  it("rejects 4 patterns with ToolError 4002", () => {
    expectToolError(4002, () => recombine(loadPatterns().slice(0, 4)));
  });

  it("echoes the innovation goal into the hypotheses", () => {
    const patterns = loadPatterns();
    const result = recombine([patterns[0], patterns[1]], "出海市場");
    expect(result.hypotheses.some((h) => h.includes("出海市場"))).toBe(true);
  });
});

describe("resolveBasePatterns", () => {
  it("resolves valid ids to their KB patterns in request order", () => {
    const patterns = loadPatterns();
    const resolved = resolveBasePatterns([patterns[2].model_id_name, patterns[0].model_id_name]);
    expect(resolved.map((p) => p.model_id_name)).toEqual([
      patterns[2].model_id_name,
      patterns[0].model_id_name
    ]);
  });

  it("throws ToolError 4002 for an unknown id", () => {
    expectToolError(4002, () => resolveBasePatterns(["PAT_NOT_A_REAL_PATTERN", "x"]));
  });

  it("throws ToolError 4002 when the id count is outside [2,3]", () => {
    const patterns = loadPatterns();
    expectToolError(4002, () => resolveBasePatterns([patterns[0].model_id_name]));
    expectToolError(
      4002,
      () => resolveBasePatterns(patterns.slice(0, 4).map((p) => p.model_id_name))
    );
  });
});

// ---------------------------------------------------------------------------
// Engine: decouplingAnalysis — CVC step aggregation + friction suggestions
// ---------------------------------------------------------------------------

describe("decouplingAnalysis", () => {
  const steps = [
    { stage: "Evaluate" as const, activity_name: "搜尋比較方案", cost_type: "Time" as const },
    { stage: "Use" as const, activity_name: "日常使用維護", cost_type: "Effort" as const },
    { stage: "Use" as const, activity_name: "耗材補給", cost_type: "Financial" as const },
    { stage: "Pay" as const, activity_name: "付款作業", cost_type: "Financial" as const }
  ];

  it("sums total_cost by stage across steps", () => {
    const result = decouplingAnalysis(steps);
    expect(result.total_cost_by_stage).toEqual({ Evaluate: 1, Use: 2, Pay: 1 });
  });

  it("biggest_gap is the stage with the highest total cost", () => {
    const result = decouplingAnalysis(steps);
    expect(result.biggest_gap).toEqual({ stage: "Use" });
  });

  it("on a tie, biggest_gap is the earliest stage in CVC order", () => {
    // Evaluate and Pay tie at 1; Evaluate comes first in CVC_STAGES.
    const result = decouplingAnalysis([
      { stage: "Pay", activity_name: "付款", cost_type: "Financial" },
      { stage: "Evaluate", activity_name: "評估", cost_type: "Time" }
    ]);
    expect(result.biggest_gap).toEqual({ stage: "Evaluate" });
  });

  it("every step yields a friction point whose suggestion comes from a same-stage pattern trigger", () => {
    const result = decouplingAnalysis(steps);
    expect(result.friction_points).toHaveLength(steps.length);
    const patterns = loadPatterns();
    for (const fp of result.friction_points) {
      expect(fp.suggestion.trim().length).toBeGreaterThan(0);
      const sameStage = patterns.filter((p) => p.decoupling_stage === fp.stage);
      expect(sameStage.map((p) => p.mcp_prompt_trigger)).toContain(fp.suggestion);
    }
  });

  it("empty steps throw ToolError 4002", () => {
    expectToolError(4002, () => decouplingAnalysis([]));
  });
});

// ---------------------------------------------------------------------------
// Engine: epicenterIdeation — 5 epicenters, valid pattern_refs, 9 canvas hints
// ---------------------------------------------------------------------------

describe("epicenterIdeation", () => {
  it("accepts all 5 epicenter values, each returning ≥1 direction with KB-valid pattern_refs", () => {
    for (const epicenter of EPICENTERS) {
      const result = epicenterIdeation(epicenter);
      expect(result.ideation_directions.length, epicenter).toBeGreaterThanOrEqual(1);
      for (const direction of result.ideation_directions) {
        expect(direction.angle.trim().length).toBeGreaterThan(0);
        expect(direction.pattern_refs.length).toBeGreaterThan(0);
        for (const ref of direction.pattern_refs) {
          expect(GASSMANN_IDS, `${epicenter}: unknown pattern_ref ${ref}`).toContain(ref);
        }
      }
    }
  });

  it("canvas_hints covers all 9 BLOCK_KEYS with non-empty strings", () => {
    for (const epicenter of EPICENTERS) {
      const result = epicenterIdeation(epicenter);
      expect(Object.keys(result.canvas_hints).sort()).toEqual([...BLOCK_KEYS].sort());
      for (const key of BLOCK_KEYS) {
        expect(result.canvas_hints[key].trim().length, `${epicenter}/${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("Resource-driven directions target KEY_RESOURCES / KEY_ACTIVITIES", () => {
    const result = epicenterIdeation("Resource-driven");
    const angles = result.ideation_directions.map((d) => d.angle).join("|");
    expect(angles).toContain("KEY_RESOURCES");
    expect(angles).toContain("KEY_ACTIVITIES");
  });

  it("constraints are surfaced in the canvas hints", () => {
    const result = epicenterIdeation("Offer-driven", ["預算上限 100 萬"]);
    expect(Object.values(result.canvas_hints).join("|")).toContain("預算上限 100 萬");
  });
});

// ---------------------------------------------------------------------------
// Tool: MCP round trips through registerRecombinationTools
// ---------------------------------------------------------------------------

describe("recombination trio tools (MCP round trips)", () => {
  async function connectTestClient() {
    const server = new McpServer({ name: "bm-orchestrator-server", version: "1.0.0" });
    registerRecombinationTools(server);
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

  it("all three tools are discoverable in tools/list", async () => {
    const { server, client } = await connectTestClient();
    const { tools } = await client.listTools();
    for (const name of ["bm_pattern_recombine", "bm_decoupling_analysis", "bm_epicenter_ideation"]) {
      expect(tools.map((t) => t.name)).toContain(name);
    }
    await client.close();
    await server.close();
  });

  it("bm_pattern_recombine happy path with a live session", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const patterns = loadPatterns();
    const result = await client.callTool({
      name: "bm_pattern_recombine",
      arguments: {
        session_handle: handle,
        base_pattern_ids: [patterns[0].model_id_name, patterns[1].model_id_name],
        innovation_goal: "提升黏著度"
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    const combined = sc.combined_model as { name: string; sources: string[] };
    expect(combined.name).toContain(patterns[0].model_id_name);
    expect(combined.name).toContain(patterns[1].model_id_name);
    expect(Array.isArray(sc.hypotheses)).toBe(true);
    await client.close();
    await server.close();
  });

  it("bm_pattern_recombine with an unknown pattern id surfaces 4002", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_pattern_recombine",
        arguments: { session_handle: handle, base_pattern_ids: ["PAT_FAKE", " PAT_FAKE_2"] }
      })
    ).rejects.toMatchObject({ code: 4002 });
    await client.close();
    await server.close();
  });

  it("bm_pattern_recombine with 1 id surfaces -32602 (zod min)", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_pattern_recombine",
        arguments: { session_handle: handle, base_pattern_ids: [KB_IDS[0]] }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_decoupling_analysis happy path aggregates by stage", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_decoupling_analysis",
      arguments: {
        session_handle: handle,
        industry_cvc_steps: [
          { stage: "Evaluate", activity_name: "搜尋比較", cost_type: "Time" },
          { stage: "Use", activity_name: "使用維護", cost_type: "Effort" },
          { stage: "Use", activity_name: "耗材", cost_type: "Financial" }
        ]
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.total_cost_by_stage).toEqual({ Evaluate: 1, Use: 2 });
    expect(sc.biggest_gap).toEqual({ stage: "Use" });
    expect(sc.friction_points).toHaveLength(3);
    await client.close();
    await server.close();
  });

  it("bm_epicenter_ideation happy path for each of the 5 epicenters", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    for (const epicenter of EPICENTERS) {
      const result = await client.callTool({
        name: "bm_epicenter_ideation",
        arguments: { session_handle: handle, epicenter }
      });
      const sc = result.structuredContent as Record<string, unknown>;
      expect(sc.status).toBe("SUCCESS");
      expect(sc.epicenter).toBe(epicenter);
      const directions = sc.ideation_directions as { angle: string; pattern_refs: string[] }[];
      expect(directions.length).toBeGreaterThanOrEqual(1);
      for (const d of directions) {
        for (const ref of d.pattern_refs) {
          expect(GASSMANN_IDS).toContain(ref);
        }
      }
      expect(Object.keys(sc.canvas_hints as object).sort()).toEqual([...BLOCK_KEYS].sort());
    }
    await client.close();
    await server.close();
  });

  it("unknown session handle surfaces 4003 on all three tools", async () => {
    const { server, client } = await connectTestClient();
    const cases: [string, Record<string, unknown>][] = [
      [
        "bm_pattern_recombine",
        { session_handle: "bmsess_00000000-0000-4000-8000-000000000000", base_pattern_ids: [KB_IDS[0], KB_IDS[1]] }
      ],
      [
        "bm_decoupling_analysis",
        {
          session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
          industry_cvc_steps: [{ stage: "Use", activity_name: "x", cost_type: "Time" }]
        }
      ],
      ["bm_epicenter_ideation", { session_handle: "bmsess_00000000-0000-4000-8000-000000000000", epicenter: "Resource-driven" }]
    ];
    for (const [name, args] of cases) {
      await expect(client.callTool({ name, arguments: args })).rejects.toMatchObject({ code: 4003 });
    }
    await client.close();
    await server.close();
  });

  it("invalid epicenter enum surfaces -32602", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_epicenter_ideation",
        arguments: { session_handle: handle, epicenter: "Ego-driven" }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});

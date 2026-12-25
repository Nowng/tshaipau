/**
 * tests/hypothesis.test.ts — Task 8: hypothesis matrix + storyboard narrative.
 *
 * Engine: hypothesisMatrix / storyboard (src/engine/hypothesis.ts)
 * Tools:  bm_hypothesis_matrix / bm_storyboard_narrative via
 *         registerHypothesisTools. Both tools read canvas state, so they are
 *         session-gated like the Task 5/6/7 tools (unknown/expired session or
 *         session without canvas → 4003).
 */
import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createCanvas } from "../src/engine/canvas_manager.js";
import { hypothesisMatrix, storyboard } from "../src/engine/hypothesis.js";
import { createSession, getSession, type Canvas } from "../src/engine/session.js";
import { BLOCK_KEYS, type BLOCK_KEY } from "../src/schema/bm_schemas.js";
import { registerHypothesisTools } from "../src/handlers/tools.js";

const DV_VALUES = ["Desirability", "Viability", "Feasibility"] as const;

/** Build a Canvas object directly (no integrity audit — engine tests only). */
function makeCanvas(blocks: Partial<Record<BLOCK_KEY, string[]>> = {}): Canvas {
  const filled = {} as Record<BLOCK_KEY, { id: string; text: string }[]>;
  for (const key of BLOCK_KEYS) {
    filled[key] = (blocks[key] ?? []).map((text, i) => ({
      id: `id-${key}-${i}`,
      text
    }));
  }
  return {
    canvas_id: "canvas-test",
    session_handle: "bmsess_test",
    metadata: { title: "測試", industry: "SaaS", version: 1, updated_at: new Date().toISOString() },
    blocks: filled
  };
}

/** Full canvas: every block populated with ≥2 items (no thin/empty rule fires). */
function fullCanvas(): Canvas {
  const blocks: Partial<Record<BLOCK_KEY, string[]>> = {};
  for (const key of BLOCK_KEYS) {
    blocks[key] = [`${key} 項目一`, `${key} 項目二`, `${key} 項目三`];
  }
  return makeCanvas(blocks);
}

async function connectHypothesisClient(): Promise<{ client: Client; server: McpServer }> {
  const server = new McpServer({ name: "bm-orchestrator-server", version: "1.0.0" });
  registerHypothesisTools(server);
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
  return { client, server };
}

/** Real session carrying a canvas built from the given block contents. */
function sessionWithCanvas(blocks: Partial<Record<BLOCK_KEY, string[]>> = {}): string {
  const handle = createSession();
  const session = getSession(handle);
  if (!session) throw new Error("session not created");
  session.canvas = makeCanvas(blocks);
  return handle;
}

// ---------------------------------------------------------------------------
// Engine: hypothesisMatrix

describe("hypothesisMatrix", () => {
  it("returns >= 3 assumptions on an empty canvas, each with a valid experiment", () => {
    const r = hypothesisMatrix(makeCanvas());
    expect(r.riskiest_assumptions.length).toBeGreaterThanOrEqual(3);
    for (const a of r.riskiest_assumptions) {
      expect(BLOCK_KEYS).toContain(a.block_key);
      expect(typeof a.assumption).toBe("string");
      expect(a.assumption.length).toBeGreaterThan(0);
      expect(DV_VALUES).toContain(a.desirability_viability);
      expect(typeof a.mvp_experiment).toBe("string");
      expect(a.mvp_experiment.length).toBeGreaterThan(0);
    }
    expect(Array.isArray(r.experiments)).toBe(true);
    expect(r.experiments.length).toBeGreaterThanOrEqual(3);
    for (const e of r.experiments) {
      expect(typeof e).toBe("string");
      expect(e.length).toBeGreaterThan(0);
    }
  });

  it("derives the pinned desirability/viability experiments from an empty canvas", () => {
    const r = hypothesisMatrix(makeCanvas());
    const vp = r.riskiest_assumptions.find((a) => a.block_key === "VALUE_PROPOSITION");
    expect(vp).toBeDefined();
    expect(vp!.desirability_viability).toBe("Desirability");
    expect(vp!.mvp_experiment).toContain("Landing Page 預售測試點擊率");
    const rs = r.riskiest_assumptions.find((a) => a.block_key === "REVENUE_STREAMS");
    expect(rs).toBeDefined();
    expect(rs!.desirability_viability).toBe("Viability");
    expect(rs!.mvp_experiment).toContain("A/B 定價測試驗證 ARPU");
  });

  it("still returns entries on a fully populated canvas (not a crash, not empty)", () => {
    const r = hypothesisMatrix(fullCanvas());
    expect(r.riskiest_assumptions.length).toBeGreaterThanOrEqual(3);
    expect(r.experiments.length).toBeGreaterThanOrEqual(3);
    // A complete canvas falls back to the standing assumption pool: all three
    // DV categories must still be represented.
    const dvs = new Set(r.riskiest_assumptions.map((a) => a.desirability_viability));
    expect(dvs.has("Desirability")).toBe(true);
    expect(dvs.has("Viability")).toBe(true);
    expect(dvs.has("Feasibility")).toBe(true);
  });

  it("flags thin KEY_ACTIVITIES / KEY_PARTNERS as feasibility experiments", () => {
    // Populate everything except KA/KP (empty) and KR (1 item = thin).
    const blocks: Partial<Record<BLOCK_KEY, string[]>> = {};
    for (const key of BLOCK_KEYS) {
      blocks[key] = [`${key} 項目一`, `${key} 項目二`];
    }
    blocks.KEY_ACTIVITIES = [];
    blocks.KEY_PARTNERS = [];
    blocks.KEY_RESOURCES = ["僅一鍵資源"];
    const r = hypothesisMatrix(makeCanvas(blocks));
    const keys = r.riskiest_assumptions.map((a) => a.block_key);
    expect(keys).toContain("KEY_ACTIVITIES");
    expect(keys).toContain("KEY_PARTNERS");
    expect(keys).toContain("KEY_RESOURCES");
    for (const a of r.riskiest_assumptions) {
      if (["KEY_ACTIVITIES", "KEY_PARTNERS", "KEY_RESOURCES"].includes(a.block_key)) {
        expect(a.desirability_viability).toBe("Feasibility");
        expect(a.mvp_experiment.length).toBeGreaterThan(0);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Engine: storyboard

describe("storyboard", () => {
  const populated: Partial<Record<BLOCK_KEY, string[]>> = {
    CUSTOMER_SEGMENTS: ["年輕上班族"],
    VALUE_PROPOSITION: ["一頁式帳務自動化"],
    REVENUE_STREAMS: ["月費訂閱"]
  };

  it.each(["Customer_Journey", "Investor_Pitch", "Internal_Alignment"] as const)(
    "%s produces beats referencing exactly the populated block keys",
    (perspective) => {
      const r = storyboard(makeCanvas(populated), perspective);
      expect(typeof r.narrative).toBe("string");
      expect(r.narrative.length).toBeGreaterThan(0);
      expect(r.beats.length).toBeGreaterThan(0);
      const beatKeys = r.beats.map((b) => b.block_key);
      // Every beat references a populated block, and every populated block gets a beat.
      expect(new Set(beatKeys)).toEqual(new Set(Object.keys(populated)));
      for (const b of r.beats) {
        expect(typeof b.talking_point).toBe("string");
        expect(b.talking_point.length).toBeGreaterThan(0);
      }
    }
  );

  it("notes gaps in the narrative for an unpopulated canvas (still returns something sane)", () => {
    const r = storyboard(makeCanvas(), "Investor_Pitch");
    expect(r.beats).toEqual([]);
    expect(r.narrative.length).toBeGreaterThan(0);
    // The narrative must acknowledge the gap rather than pretend the canvas is done.
    expect(r.narrative).toContain("缺口");
    for (const key of BLOCK_KEYS) {
      expect(r.narrative).toContain(key);
    }
  });
});

// ---------------------------------------------------------------------------
// Tools: MCP round-trip

describe("hypothesis tools (MCP round-trip)", () => {
  it("registers both hypothesis tools", async () => {
    const { client, server } = await connectHypothesisClient();
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toContain("bm_hypothesis_matrix");
    expect(names).toContain("bm_storyboard_narrative");
    await client.close();
    await server.close();
  });

  it("bm_hypothesis_matrix returns >= 3 assumptions for a live session's canvas", async () => {
    const { client, server } = await connectHypothesisClient();
    const handle = sessionWithCanvas();
    const result = await client.callTool({
      name: "bm_hypothesis_matrix",
      arguments: { session_handle: handle }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    expect((sc.riskiest_assumptions as unknown[]).length).toBeGreaterThanOrEqual(3);
    expect((sc.experiments as unknown[]).length).toBeGreaterThanOrEqual(3);
    await client.close();
    await server.close();
  });

  it("bm_storyboard_narrative returns beats for a live session's canvas", async () => {
    const { client, server } = await connectHypothesisClient();
    const handle = sessionWithCanvas({
      VALUE_PROPOSITION: ["一頁式帳務自動化"],
      REVENUE_STREAMS: ["月費訂閱"]
    });
    const result = await client.callTool({
      name: "bm_storyboard_narrative",
      arguments: { session_handle: handle, perspective: "Investor_Pitch" }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    expect(sc.perspective).toBe("Investor_Pitch");
    const beats = sc.beats as { block_key: string; talking_point: string }[];
    expect(beats.map((b) => b.block_key).sort()).toEqual([
      "REVENUE_STREAMS",
      "VALUE_PROPOSITION"
    ]);
    await client.close();
    await server.close();
  });

  it("bm_storyboard_narrative rejects an unknown perspective with -32602", async () => {
    const { client, server } = await connectHypothesisClient();
    const handle = sessionWithCanvas();
    await expect(
      client.callTool({
        name: "bm_storyboard_narrative",
        arguments: { session_handle: handle, perspective: "Sales_Deck" }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("both tools reject unknown sessions with 4003", async () => {
    const { client, server } = await connectHypothesisClient();
    const bogus = "bmsess_00000000-0000-4000-8000-000000000000";
    await expect(
      client.callTool({ name: "bm_hypothesis_matrix", arguments: { session_handle: bogus } })
    ).rejects.toMatchObject({ code: 4003 });
    await expect(
      client.callTool({
        name: "bm_storyboard_narrative",
        arguments: { session_handle: bogus, perspective: "Customer_Journey" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("both tools reject a session that has no canvas with 4003", async () => {
    const { client, server } = await connectHypothesisClient();
    const handle = createSession(); // session exists but canvas === null
    await expect(
      client.callTool({ name: "bm_hypothesis_matrix", arguments: { session_handle: handle } })
    ).rejects.toMatchObject({ code: 4003 });
    await expect(
      client.callTool({
        name: "bm_storyboard_narrative",
        arguments: { session_handle: handle, perspective: "Internal_Alignment" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });
});

// keep createCanvas import used for parity with other test files' helpers
void createCanvas;

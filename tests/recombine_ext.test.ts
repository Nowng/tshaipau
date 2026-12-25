/**
 * tests/recombine_ext.test.ts — Task 3 (Phase C): edge-driven recombination.
 *
 * Covers:
 *   - resolveBasePatternRefs: mixed-library resolution (exact PAT id → gassmann55,
 *     else exact/substring → biglist21), case-insensitivity, ambiguity and
 *     unknown-id failures (4002 naming the bad id), count guards [2,3];
 *   - recombineWithEdges: OPPOSITE_TO → adversarial path, COMBINES_WELL_WITH →
 *     synergy path, no-edge → standard path, biglist21 involvement → edge_type
 *     null / edge_driven false, pair-priority for 3 patterns, goal echo;
 *   - backward compat: pure biglist21 output identical to the legacy recombine()
 *     apart from the added fields;
 *   - proposed_canvas_diffs: the 5 diff blocks, ADD action, non-empty items
 *     shaped so they can be passed straight to bm_canvas_update_block
 *     (canvasItemSchema-valid), derived from 核心概念/revenue fields;
 *   - MCP round trips through registerRecombinationTools.
 *
 * Edge pairs chosen by reading src/data/gassmann55.json:
 *   - OPPOSITE: PAT_53 極致奢侈模式 ↔ PAT_50 以窮人為目標的商業模式
 *     (clearest adversarial pair: ultra-luxury vs poor-targeting);
 *   - SYNERGY: PAT_18 免費增值模式 ↔ PAT_48 訂購模式 (explicit
 *     combines_well_with edge, freemium + subscription);
 *   - NO EDGE: PAT_24 單一業務商業模式 has no edges and nothing links to it.
 */
import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  recombine,
  recombineWithEdges,
  resolveBasePatternRefs,
  type BasePatternRef,
  type ExtendedRecombineResult
} from "../src/engine/recombination.js";
import { loadGassmann55, loadPatterns } from "../src/engine/pattern_db.js";
import { ToolError } from "../src/engine/errors.js";
import { createSession } from "../src/engine/session.js";
import { registerRecombinationTools } from "../src/handlers/tools.js";
import { BLOCK_KEYS, canvasItemSchema, updateBlockInput, type BLOCK_KEY } from "../src/schema/bm_schemas.js";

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

/** The 5 blocks proposed_canvas_diffs may target (brief Task 3). */
const DIFF_BLOCKS: BLOCK_KEY[] = [
  "VALUE_PROPOSITION",
  "REVENUE_STREAMS",
  "KEY_RESOURCES",
  "KEY_PARTNERS",
  "COST_STRUCTURE"
];

/** PAT_53 極致奢侈模式 + PAT_50 以窮人為目標的商業模式: explicit OPPOSITE_TO edge. */
const OPPOSITE_PAIR = ["PAT_53", "PAT_50"];
/** PAT_18 免費增值模式 + PAT_48 訂購模式: explicit COMBINES_WELL_WITH edge. */
const SYNERGY_PAIR = ["PAT_18", "PAT_48"];

// ---------------------------------------------------------------------------
// Engine: resolveBasePatternRefs — mixed-library resolution
// ---------------------------------------------------------------------------

describe("resolveBasePatternRefs", () => {
  it("resolves exact PAT ids (case-insensitive, trim-aware) to gassmann55", () => {
    const refs = resolveBasePatternRefs(["PAT_18", " pat_48 "]);
    expect(refs).toHaveLength(2);
    const expectedIds = ["PAT_18", "PAT_48"];
    refs.forEach((ref, i) => {
      expect(ref.db_source).toBe("gassmann55");
      expect(ref.db_source === "gassmann55" && ref.pattern.pat_id).toBe(expectedIds[i]);
    });
  });

  it("resolves biglist21 exact model_id_names", () => {
    const refs = resolveBasePatternRefs(["免費增值 (Freemium)", "訂閱制 (Subscription)"]);
    expect(refs.map((r) => r.db_source)).toEqual(["biglist21", "biglist21"]);
    expect(refs[0].db_source === "biglist21" && refs[0].pattern.model_id_name).toBe(
      "免費增值 (Freemium)"
    );
  });

  it("accepts a mixed pair preserving request order", () => {
    const refs = resolveBasePatternRefs(["PAT_53", "免費增值 (Freemium)"]);
    expect(refs.map((r) => r.db_source)).toEqual(["gassmann55", "biglist21"]);
    const reversed = resolveBasePatternRefs(["免費增值 (Freemium)", "PAT_53"]);
    expect(reversed.map((r) => r.db_source)).toEqual(["biglist21", "gassmann55"]);
  });

  it("falls back to case-insensitive substring matching on biglist21 names", () => {
    const refs = resolveBasePatternRefs(["免費增值", "freemium"]);
    for (const ref of refs) {
      expect(ref.db_source).toBe("biglist21");
      expect(ref.db_source === "biglist21" && ref.pattern.model_id_name).toBe(
        "免費增值 (Freemium)"
      );
    }
  });

  it("throws 4002 naming the bad id for an unknown id", () => {
    const err = expectToolError(4002, () => resolveBasePatternRefs(["PAT_FAKE", "PAT_18"]));
    expect(err.message).toContain("PAT_FAKE");
  });

  it("throws 4002 when an ambiguous substring matches multiple biglist21 patterns", () => {
    // 「模式」 appears in several model_id_names (附加模式/長尾模式/合氣道模式...).
    const err = expectToolError(4002, () => resolveBasePatternRefs(["模式", "PAT_18"]));
    expect(err.message).toContain("模式");
  });

  it("throws 4002 when the id count is outside [2,3]", () => {
    expectToolError(4002, () => resolveBasePatternRefs(["PAT_18"]));
    expectToolError(4002, () =>
      resolveBasePatternRefs(["PAT_18", "PAT_24", "PAT_48", "PAT_53"])
    );
  });
});

// ---------------------------------------------------------------------------
// Engine: recombineWithEdges — edge detection + adversarial/synergy paths
// ---------------------------------------------------------------------------

describe("recombineWithEdges — edge_type / edge_driven", () => {
  it("OPPOSITE_TO pair → edge_type opposite, edge_driven true, adversarial path", () => {
    const refs = resolveBasePatternRefs(OPPOSITE_PAIR);
    const result = recombineWithEdges(refs);
    expect(result.edge_type).toBe("opposite");
    expect(result.edge_driven).toBe(true);
    // Adversarial path markers in the fused core logic and hypotheses.
    expect(result.combined_model.core_logic).toContain("對抗");
    expect(result.hypotheses[0]).toContain("OPPOSITE_TO");
    expect(result.hypotheses[0]).toContain("PAT_53 極致奢侈模式");
    expect(result.hypotheses[0]).toContain("PAT_50 以窮人為目標的商業模式");
    expect(result.combined_model.sources).toEqual([
      "PAT_53 極致奢侈模式",
      "PAT_50 以窮人為目標的商業模式"
    ]);
  });

  it("COMBINES_WELL_WITH pair → edge_type synergy, edge_driven true, synergy path", () => {
    const refs = resolveBasePatternRefs(SYNERGY_PAIR);
    const result = recombineWithEdges(refs);
    expect(result.edge_type).toBe("synergy");
    expect(result.edge_driven).toBe(true);
    expect(result.combined_model.core_logic).toContain("協同");
    expect(result.hypotheses[0]).toContain("COMBINES_WELL_WITH");
  });

  it("edge is symmetrized: reverse order still detects the edge", () => {
    const refs = resolveBasePatternRefs([...OPPOSITE_PAIR].reverse());
    const result = recombineWithEdges(refs);
    expect(result.edge_type).toBe("opposite");
    expect(result.edge_driven).toBe(true);
  });

  it("gassmann pair without any edge → edge_type none, edge_driven false, standard path", () => {
    // PAT_24 has no edges and nothing links to it.
    const refs = resolveBasePatternRefs(["PAT_24", "PAT_01"]);
    const result = recombineWithEdges(refs);
    expect(result.edge_type).toBe("none");
    expect(result.edge_driven).toBe(false);
    expect(result.combined_model.core_logic).toContain("強制融合");
  });

  it("any biglist21 involvement → edge_type null, edge_driven false", () => {
    const mixed = resolveBasePatternRefs(["PAT_18", "免費增值 (Freemium)"]);
    const mixedResult = recombineWithEdges(mixed);
    expect(mixedResult.edge_type).toBeNull();
    expect(mixedResult.edge_driven).toBe(false);

    const biglist = loadPatterns().slice(0, 2);
    const pureResult = recombineWithEdges(
      biglist.map((p) => ({ db_source: "biglist21" as const, pattern: p }))
    );
    expect(pureResult.edge_type).toBeNull();
    expect(pureResult.edge_driven).toBe(false);
  });

  it("3 patterns: opposite takes priority over synergy across pairs", () => {
    // PAT_01 ↔ PAT_15 is OPPOSITE_TO; PAT_01 ↔ PAT_31 is COMBINES_WELL_WITH.
    const refs = resolveBasePatternRefs(["PAT_01", "PAT_15", "PAT_31"]);
    const result = recombineWithEdges(refs);
    expect(result.edge_type).toBe("opposite");
    expect(result.edge_driven).toBe(true);
  });

  it("echoes the innovation goal into edge-path hypotheses", () => {
    const refs = resolveBasePatternRefs(SYNERGY_PAIR);
    const result = recombineWithEdges(refs, "出海市場");
    expect(result.hypotheses.some((h) => h.includes("出海市場"))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Engine: backward compat — pure biglist21 output unchanged
// ---------------------------------------------------------------------------

describe("recombineWithEdges — backward compatibility", () => {
  it("pure biglist21: combined_model and hypotheses are identical to legacy recombine()", () => {
    const patterns = loadPatterns().slice(0, 2);
    const legacy = recombine(patterns);
    const extended = recombineWithEdges(
      patterns.map((p) => ({ db_source: "biglist21" as const, pattern: p }))
    );
    expect(extended.combined_model).toEqual(legacy.combined_model);
    expect(extended.hypotheses).toEqual(legacy.hypotheses);
  });

  it("legacy recombine() still accepts Pattern[] and rejects bad counts", () => {
    const patterns = loadPatterns();
    expect(() => recombine(patterns.slice(0, 1))).toThrow(ToolError);
    expect(() => recombine(patterns.slice(0, 4))).toThrow(ToolError);
  });
});

// ---------------------------------------------------------------------------
// Engine: proposed_canvas_diffs
// ---------------------------------------------------------------------------

describe("recombineWithEdges — proposed_canvas_diffs", () => {
  it("covers exactly the 5 diff blocks with ADD action and per-pattern items", () => {
    const refs = resolveBasePatternRefs(OPPOSITE_PAIR);
    const result = recombineWithEdges(refs);
    const diffs = result.proposed_canvas_diffs;
    expect(diffs.map((d) => d.block_name).sort()).toEqual([...DIFF_BLOCKS].sort());
    for (const diff of diffs) {
      expect(DIFF_BLOCKS).toContain(diff.block_name);
      expect(diff.action).toBe("ADD");
      expect(diff.items).toHaveLength(2); // one item per base pattern
      for (const item of diff.items) {
        expect(item.text.trim().length).toBeGreaterThan(0);
        expect(Array.isArray(item.tags)).toBe(true);
        expect(item.tags!.length).toBeGreaterThan(0);
      }
    }
  });

  it("items are shaped for bm_canvas_update_block (canvasItemSchema-valid, valid blocks)", () => {
    const refs = resolveBasePatternRefs(SYNERGY_PAIR);
    const result = recombineWithEdges(refs);
    for (const diff of result.proposed_canvas_diffs) {
      expect(BLOCK_KEYS).toContain(diff.block_name);
      expect(diff.action).toBe("ADD");
      for (const item of diff.items) {
        const parsed = canvasItemSchema.parse({ text: item.text, tags: item.tags });
        expect(parsed.text).toBe(item.text);
      }
    }
  });

  it("wrapper key is block_name — diffs serialize without a legacy `block` key", () => {
    const refs = resolveBasePatternRefs(OPPOSITE_PAIR);
    const result = recombineWithEdges(refs);
    for (const diff of result.proposed_canvas_diffs) {
      expect(Object.keys(diff).sort()).toEqual(["action", "block_name", "items"]);
      expect(JSON.parse(JSON.stringify(diff))).not.toHaveProperty("block");
    }
  });

  it("each diff is a valid updateBlockInput payload once a session_handle is attached", () => {
    const refs = resolveBasePatternRefs(SYNERGY_PAIR);
    const result = recombineWithEdges(refs);
    for (const diff of result.proposed_canvas_diffs) {
      const parsed = updateBlockInput.parse({
        session_handle: "pin-test-session",
        block_name: diff.block_name,
        action: diff.action,
        items: diff.items
      });
      expect(parsed.block_name).toBe(diff.block_name);
      expect(parsed.items).toHaveLength(diff.items.length);
    }
  });

  it("gassmann diffs derive from 核心概念 / representative companies / decoupling stages", () => {
    const refs = resolveBasePatternRefs(OPPOSITE_PAIR);
    const result = recombineWithEdges(refs);
    const byBlock = new Map(result.proposed_canvas_diffs.map((d) => [d.block_name, d]));

    // VALUE_PROPOSITION carries the 核心概念 of PAT_53.
    const vp = byBlock.get("VALUE_PROPOSITION")!;
    const pat53 = loadGassmann55().find((p) => p.pat_id === "PAT_53")!;
    expect(vp.items[0].text).toContain(pat53.core_concept);

    // KEY_PARTNERS carries PAT_53's representative companies.
    const kp = byBlock.get("KEY_PARTNERS")!;
    expect(kp.items[0].text).toContain("Hermès");

    // COST_STRUCTURE carries the CVC decoupling stages (PAT_53: Pay).
    const cs = byBlock.get("COST_STRUCTURE")!;
    expect(cs.items[0].text).toContain("Pay");
  });

  it("biglist21 diffs derive from revenue_cost_structure / key_success_factors", () => {
    const freemium = loadPatterns().find((p) => p.model_id_name === "免費增值 (Freemium)")!;
    const refs: BasePatternRef[] = [
      { db_source: "biglist21", pattern: freemium },
      { db_source: "biglist21", pattern: loadPatterns()[1] }
    ];
    const result = recombineWithEdges(refs);
    const byBlock = new Map(result.proposed_canvas_diffs.map((d) => [d.block_name, d]));
    expect(byBlock.get("REVENUE_STREAMS")!.items[0].text).toContain(
      freemium.revenue_cost_structure
    );
    expect(byBlock.get("KEY_RESOURCES")!.items[0].text).toContain(
      freemium.key_success_factors[0]
    );
    // M1: biglist21 carries a singular decoupling_stage.
    expect(byBlock.get("COST_STRUCTURE")!.items[0].text).toContain(freemium.decoupling_stage);
  });

  it("every diff item tags its provenance (pattern display name + db_source)", () => {
    const refs = resolveBasePatternRefs(["PAT_18", "免費增值 (Freemium)"]);
    const result = recombineWithEdges(refs);
    for (const diff of result.proposed_canvas_diffs) {
      expect(diff.items[0].tags).toContain("PAT_18 免費增值模式");
      expect(diff.items[0].tags).toContain("gassmann55");
      expect(diff.items[1].tags).toContain("免費增值 (Freemium)");
      expect(diff.items[1].tags).toContain("biglist21");
    }
  });
});

// ---------------------------------------------------------------------------
// Tool: MCP round trips through registerRecombinationTools
// ---------------------------------------------------------------------------

describe("bm_pattern_recombine — Task 3 round trips", () => {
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

  it("accepts mixed PAT + biglist ids and returns the added fields", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_pattern_recombine",
      arguments: {
        session_handle: handle,
        base_pattern_ids: ["PAT_18", "免費增值 (Freemium)"],
        innovation_goal: "提升黏著度"
      }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.session_handle).toBe(handle);
    expect(sc.edge_type).toBeNull();
    expect(sc.edge_driven).toBe(false);
    expect(Array.isArray(sc.proposed_canvas_diffs)).toBe(true);
    expect((sc.proposed_canvas_diffs as unknown[]).length).toBe(5);
    expect((sc.hypotheses as string[]).length).toBeGreaterThanOrEqual(1);
    await client.close();
    await server.close();
  });

  it("reports edge_type opposite for a real OPPOSITE_TO pair", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_pattern_recombine",
      arguments: { session_handle: handle, base_pattern_ids: OPPOSITE_PAIR }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.edge_type).toBe("opposite");
    expect(sc.edge_driven).toBe(true);
    await client.close();
    await server.close();
  });

  it("reports edge_type synergy for a real COMBINES_WELL_WITH pair", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_pattern_recombine",
      arguments: { session_handle: handle, base_pattern_ids: SYNERGY_PAIR }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.edge_type).toBe("synergy");
    expect(sc.edge_driven).toBe(true);
    await client.close();
    await server.close();
  });

  it("unknown PAT-style id still surfaces 4002 through the tool", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_pattern_recombine",
        arguments: { session_handle: handle, base_pattern_ids: ["PAT_FAKE", "PAT_18"] }
      })
    ).rejects.toMatchObject({ code: 4002 });
    await client.close();
    await server.close();
  });

  it("1 id still surfaces -32602 (zod min) even with PAT ids", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    await expect(
      client.callTool({
        name: "bm_pattern_recombine",
        arguments: { session_handle: handle, base_pattern_ids: ["PAT_18"] }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("mixed-library result keeps legacy combined_model shape for biglist names", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession();
    const result = await client.callTool({
      name: "bm_pattern_recombine",
      arguments: { session_handle: handle, base_pattern_ids: ["免費增值", "訂閱制"] }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    const combined = sc.combined_model as { name: string; sources: string[] };
    expect(combined.name).toContain("免費增值 (Freemium)");
    expect(combined.name).toContain("訂閱制 (Subscription)");
    expect(combined.sources).toEqual(["免費增值 (Freemium)", "訂閱制 (Subscription)"]);
    await client.close();
    await server.close();
  });
});

// Sanity: ExtendedRecombineResult type is consumable (compile-time shape check).
void (0 as unknown as ExtendedRecombineResult).edge_type;

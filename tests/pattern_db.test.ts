import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { loadPatterns, searchPatterns, type Pattern } from "../src/engine/pattern_db.js";
import { registerPatternTools } from "../src/handlers/tools.js";
import { CATEGORIES, CVC_STAGES } from "../src/schema/bm_schemas.js";
import { ToolError } from "../src/engine/errors.js";

/** The 4 pattern categories the KB uses (CATEGORIES minus the input-only "ALL" wildcard). */
const PATTERN_CATEGORIES = ["Revenue", "Platform", "Operation", "Strategy"] as const;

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

/** Non-empty string check (trim-aware) for the 9-field schema. */
function expectNonEmptyString(value: unknown, field: string, patternId: string): void {
  expect(typeof value, `${patternId}.${field} must be a string`).toBe("string");
  expect((value as string).trim().length, `${patternId}.${field} must be non-empty`).toBeGreaterThan(0);
}

/** Non-empty string-array check for the 9-field schema. */
function expectNonEmptyStringArray(value: unknown, field: string, patternId: string): void {
  expect(Array.isArray(value), `${patternId}.${field} must be an array`).toBe(true);
  expect((value as string[]).length, `${patternId}.${field} must be non-empty`).toBeGreaterThan(0);
  for (const item of value as string[]) {
    expectNonEmptyString(item, `${patternId}.${field}[]`, patternId);
  }
}

// ---------------------------------------------------------------------------
// Engine: loadPatterns — 21 patterns × 9 fields (大清單 §一/§二)
// ---------------------------------------------------------------------------

describe("loadPatterns", () => {
  it("loads exactly the 21 patterns from 大清單 §二, with unique model names", () => {
    const patterns = loadPatterns();
    expect(patterns).toHaveLength(21);
    const names = patterns.map((p) => p.model_id_name);
    expect(new Set(names).size).toBe(21);
    // Source-order anchors: #1 Freemium … #21 Trash-to-Cash.
    expect(names[0]).toBe("免費增值 (Freemium)");
    expect(names[20]).toBe("垃圾變現 / 循環經濟 (Trash-to-Cash / Circular Economy)");
  });

  it("every pattern has all 9 schema fields non-empty", () => {
    for (const p of loadPatterns()) {
      const id = p.model_id_name;
      expectNonEmptyString(p.model_id_name, "model_id_name", id);
      expectNonEmptyString(p.core_logic, "core_logic", id);
      expectNonEmptyString(p.revenue_cost_structure, "revenue_cost_structure", id);
      expectNonEmptyString(p.mcp_prompt_trigger, "mcp_prompt_trigger", id);
      expectNonEmptyStringArray(p.representative_companies, "representative_companies", id);
      expectNonEmptyStringArray(p.key_success_factors, "key_success_factors", id);
      expectNonEmptyStringArray(p.risk_implementation_barriers, "risk_implementation_barriers", id);
      expectNonEmptyString(p.category, "category", id);
      expectNonEmptyString(p.decoupling_stage, "decoupling_stage", id);
    }
  });

  it("every category and decoupling_stage is inside the pinned enums", () => {
    for (const p of loadPatterns()) {
      expect(
        (PATTERN_CATEGORIES as readonly string[]).includes(p.category),
        `${p.model_id_name}: category ${p.category} not in pattern categories`
      ).toBe(true);
      expect(
        (CVC_STAGES as readonly string[]).includes(p.decoupling_stage),
        `${p.model_id_name}: stage ${p.decoupling_stage} not in CVC_STAGES`
      ).toBe(true);
      // "ALL" is an input-only wildcard and never a pattern's own category.
      expect(CATEGORIES).toContain(p.category);
    }
  });

  it("maps categories per the brief: #1-8 Revenue, #9-13 Platform, #14-17 Operation, #18-21 Strategy", () => {
    const counts: Record<string, number> = { Revenue: 0, Platform: 0, Operation: 0, Strategy: 0 };
    for (const p of loadPatterns()) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    expect(counts).toEqual({ Revenue: 8, Platform: 5, Operation: 4, Strategy: 4 });
  });
});

// ---------------------------------------------------------------------------
// Engine: searchPatterns — filters + 4002 on empty (Review Focus #3)
// ---------------------------------------------------------------------------

describe("searchPatterns", () => {
  it("default source \"all\" merges both libraries: 21 biglist21 + 55 gassmann55", () => {
    // Task 2: the default is cross-library (plan Global Constraint: source
    // default "all"); the biglist21 side keeps its legacy semantics and order
    // inside the merged result.
    expect(searchPatterns({})).toHaveLength(76);
    expect(searchPatterns()).toHaveLength(76);
    const all = searchPatterns({});
    expect(all.filter((p) => p.db_source === "biglist21")).toHaveLength(21);
    expect(all.filter((p) => p.db_source === "gassmann55")).toHaveLength(55);
    expect(all[0]).toMatchObject({ db_source: "biglist21", model_id_name: "免費增值 (Freemium)" });
  });

  it("category filter Revenue returns exactly the 8 revenue patterns", () => {
    const results = searchPatterns({ category: "Revenue" });
    expect(results).toHaveLength(8);
    for (const p of results) {
      expect(p.category).toBe("Revenue");
    }
  });

  it("category filter Platform/Operation/Strategy returns 5/4/4", () => {
    expect(searchPatterns({ category: "Platform" })).toHaveLength(5);
    expect(searchPatterns({ category: "Operation" })).toHaveLength(4);
    expect(searchPatterns({ category: "Strategy" })).toHaveLength(4);
  });

  it('category "ALL" acts as the no-filter wildcard → full cross-library merge (76)', () => {
    expect(searchPatterns({ category: "ALL" })).toHaveLength(76);
  });

  it("decoupling_stage filter Use is unified across both libraries (ruling 2)", () => {
    // biglist21: 5 patterns at stage Use; gassmann55: 10 with "Use" among
    // their decoupling_stages → 15 merged hits, stage-inclusion on both sides.
    const results = searchPatterns({ decoupling_stage: "Use" });
    expect(results).toHaveLength(15);
    for (const p of results) {
      if (p.db_source === "biglist21") {
        expect(p.decoupling_stage).toBe("Use");
      } else {
        expect(p.decoupling_stages).toContain("Use");
      }
    }
  });

  it('query "剃刀" matches at least the two razor patterns', () => {
    const results = searchPatterns({ query: "剃刀" });
    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.map((p) => p.model_id_name)).toContain("剃刀與刀片 (Razor & Blade / 誘餌與魚鉤)");
  });

  it("query substring-matches across model_id_name, core_logic and mcp_prompt_trigger", () => {
    // English name fragment (model_id_name):
    const byName = searchPatterns({ query: "Freemium" });
    expect(byName.map((p) => p.model_id_name)).toContain("免費增值 (Freemium)");
    // core_logic-only fragment (顧客鎖入 #17): "轉移成本" appears in its core logic.
    const byLogic = searchPatterns({ query: "轉移成本" });
    expect(byLogic.map((p) => p.model_id_name)).toContain("顧客鎖入與高轉移成本 (Lock-in)");
    // mcp_prompt_trigger-only fragment (合氣道 #19): "逆向定位" appears only in its trigger.
    const byTrigger = searchPatterns({ query: "逆向定位" });
    expect(byTrigger.map((p) => p.model_id_name)).toContain("合氣道模式 (Aikido)");
  });

  it("query matching is case-insensitive", () => {
    expect(searchPatterns({ query: "freemium" })).toEqual(searchPatterns({ query: "Freemium" }));
  });

  it("an empty/whitespace query is treated as no filter (full cross-library merge)", () => {
    expect(searchPatterns({ query: "" })).toHaveLength(76);
    expect(searchPatterns({ query: "   " })).toHaveLength(76);
  });

  it("combines category + stage + query filters (AND semantics)", () => {
    const results = searchPatterns({ category: "Platform", decoupling_stage: "Use" });
    expect(results.length).toBeGreaterThanOrEqual(1);
    for (const p of results) {
      expect(p.category).toBe("Platform");
      expect(p.decoupling_stage).toBe("Use");
    }
    const narrowed = searchPatterns({ category: "Revenue", query: "剃刀" });
    expect(narrowed.length).toBeGreaterThanOrEqual(1);
    for (const p of narrowed) {
      expect(p.category).toBe("Revenue");
    }
  });

  it("throws ToolError 4002 Pattern_NotFound when nothing matches (never an empty array)", () => {
    const err = expectToolError(4002, () => searchPatterns({ query: "zzz-not-exist" }));
    expect(err.message).toBe("Pattern_NotFound");
    expect(() => searchPatterns({ category: "Revenue", decoupling_stage: "Dispose", query: "zzz" })).toThrow(ToolError);
  });
});

// ---------------------------------------------------------------------------
// Tool: bm_pattern_search MCP round trips (registered via
// registerToolWithJsonRpcErrors — a plain registerTool() registration would be
// uncallable (-32601), pinned in tests/canvas.test.ts)
// ---------------------------------------------------------------------------

describe("bm_pattern_search tool (MCP round trips)", () => {
  async function connectTestClient() {
    const server = new McpServer({ name: "bm-orchestrator-server", version: "1.0.0" });
    registerPatternTools(server);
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
    expect(tools.map((t) => t.name)).toContain("bm_pattern_search");
    await client.close();
    await server.close();
  });

  it("stateless happy path: no arguments merges both libraries (21 + 55) with db_source tags", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_search", arguments: {} });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.count).toBe(76); // Task 2: default source "all" is cross-library
    expect(Array.isArray(sc.patterns)).toBe(true);
    expect(sc.patterns).toHaveLength(76);
    expect(sc.query).toBeNull();
    expect(sc.category).toBeNull();
    expect(sc.decoupling_stage).toBeNull();
    expect(sc.source).toBe("all");
    const patterns = sc.patterns as (Pattern & { db_source: string })[];
    expect(patterns[0].model_id_name).toBe("免費增值 (Freemium)"); // biglist side first
    for (const p of patterns) {
      expect(["biglist21", "gassmann55"]).toContain(p.db_source);
    }
    await client.close();
    await server.close();
  });

  it("category filter round trip: Revenue returns 8 patterns", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_search", arguments: { category: "Revenue" } });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.count).toBe(8);
    expect(sc.category).toBe("Revenue");
    const patterns = sc.patterns as Pattern[];
    for (const p of patterns) {
      expect(p.category).toBe("Revenue");
    }
    await client.close();
    await server.close();
  });

  it("keyword round trip: 剃刀 returns at least 2 matches", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_search", arguments: { query: "剃刀" } });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.count).toBeGreaterThanOrEqual(2);
    expect(sc.query).toBe("剃刀");
    await client.close();
    await server.close();
  });

  it("no match surfaces JSON-RPC error 4002 Pattern_NotFound (not an empty result)", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({ name: "bm_pattern_search", arguments: { query: "zzz-not-exist" } })
    ).rejects.toMatchObject({ code: 4002 });
    await client.close();
    await server.close();
  });

  it("invalid enum value surfaces JSON-RPC error -32602", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({ name: "bm_pattern_search", arguments: { category: "Bogus" } })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});
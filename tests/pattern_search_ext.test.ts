/**
 * tests/pattern_search_ext.test.ts — Task 2 (Phase B): cross-library search
 * engine tests (Review Focus 1) plus the gassmann55 lookup/neighbors helpers
 * Task 3 will consume.
 *
 * Covers:
 *   - default source "all" merges both libraries (21 biglist21 + 55 gassmann55),
 *     with the biglist21 side keeping its legacy semantics inside the merge;
 *   - source/dimension/pat_id filters select the correct subsets;
 *     dimension/pat_id are gassmann-only (biglist excluded), category is
 *     biglist-only (gassmann excluded), decoupling_stage is unified
 *     (stage-inclusion on both sides — ruling 2);
 *   - every hit carries db_source;
 *   - pat_id exact query is case-insensitive, returns a single result carrying
 *     neighbors; unknown pat_id → ToolError(4002);
 *   - empty neighbor lists are allowed, not errors.
 */
import { describe, expect, it } from "vitest";
import {
  getPatternNeighbors,
  loadGassmann55,
  lookupGassmann55,
  searchPatterns,
  type GassmannPattern,
  type PatternHit
} from "../src/engine/pattern_db.js";
import { ToolError } from "../src/engine/errors.js";
import { CVC_STAGES } from "../src/schema/bm_schemas.js";

const BIGLIST_COUNT = 21;
const GASSMANN_COUNT = 55;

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

/** Every neighbor ref must resolve 1:1 (same order) onto the card's edge ids. */
function expectNeighborsResolve(pattern: GassmannPattern): void {
  const kb = new Map(loadGassmann55().map((p) => [p.pat_id, p]));
  const neighbors = getPatternNeighbors(pattern);
  expect(neighbors.combines_well_with).toHaveLength(pattern.edges.combines_well_with.length);
  expect(neighbors.opposite_to).toHaveLength(pattern.edges.opposite_to.length);
  neighbors.combines_well_with.forEach((ref, i) => {
    const target = kb.get(pattern.edges.combines_well_with[i]);
    expect(target, `edge target ${pattern.edges.combines_well_with[i]} must exist`).toBeDefined();
    expect(ref).toEqual({
      pat_id: target.pat_id,
      name_zh: target.name_zh,
      concept: target.core_concept
    });
  });
  neighbors.opposite_to.forEach((ref, i) => {
    const target = kb.get(pattern.edges.opposite_to[i]);
    expect(target, `edge target ${pattern.edges.opposite_to[i]} must exist`).toBeDefined();
    expect(ref).toEqual({
      pat_id: target.pat_id,
      name_zh: target.name_zh,
      concept: target.core_concept
    });
  });
}

// ---------------------------------------------------------------------------
// Helpers (Task 3 consumption surface)
// ---------------------------------------------------------------------------

describe("loadGassmann55 / lookupGassmann55", () => {
  it("loads all 55 gassmann cards with well-formed fields", () => {
    const kb = loadGassmann55();
    expect(kb).toHaveLength(GASSMANN_COUNT);
    expect(new Set(kb.map((p) => p.pat_id)).size).toBe(GASSMANN_COUNT);
    for (const p of kb) {
      expect(p.pat_id).toMatch(/^PAT_\d{2}$/);
      expect(p.name_zh.trim().length).toBeGreaterThan(0);
      expect(p.name_en.trim().length).toBeGreaterThan(0);
      expect(["Who", "What", "How", "Why"]).toContain(p.dimension);
      expect(p.core_concept.trim().length).toBeGreaterThan(0);
      expect(Array.isArray(p.representative_companies)).toBe(true);
      expect(p.decoupling_stages.length).toBeGreaterThan(0);
      for (const s of p.decoupling_stages) {
        expect(CVC_STAGES).toContain(s);
      }
      expect(Array.isArray(p.edges.combines_well_with)).toBe(true);
      expect(Array.isArray(p.edges.opposite_to)).toBe(true);
      expect(Array.isArray(p.edges.evolved_from)).toBe(true);
    }
  });

  it("looks up a pattern by pat_id, case-insensitively and trim-aware", () => {
    expect(lookupGassmann55("PAT_18")?.pat_id).toBe("PAT_18");
    expect(lookupGassmann55("pat_18")?.pat_id).toBe("PAT_18");
    expect(lookupGassmann55(" PAT_18 ")?.pat_id).toBe("PAT_18");
    expect(lookupGassmann55("PAT_99")).toBeUndefined();
    expect(lookupGassmann55("")).toBeUndefined();
  });
});

describe("getPatternNeighbors", () => {
  it("resolves PAT_01's edges onto {pat_id, name_zh, concept} refs", () => {
    const pat01 = lookupGassmann55("PAT_01");
    expect(pat01).toBeDefined();
    const neighbors = getPatternNeighbors(pat01!);
    expect(neighbors.combines_well_with).toHaveLength(1);
    expect(neighbors.combines_well_with[0].pat_id).toBe("PAT_31");
    expect(neighbors.combines_well_with[0].name_zh).toBe("平價服務模式");
    expect(neighbors.opposite_to).toHaveLength(1);
    expect(neighbors.opposite_to[0].pat_id).toBe("PAT_15");
    expect(neighbors.opposite_to[0].name_zh).toBe("固定費用模式");
    expectNeighborsResolve(pat01!);
  });

  it("allows empty neighbor lists (PAT_29 has no edges) — not an error", () => {
    const pat29 = lookupGassmann55("PAT_29");
    expect(pat29).toBeDefined();
    expect(getPatternNeighbors(pat29!)).toEqual({
      combines_well_with: [],
      opposite_to: []
    });
  });
});

// ---------------------------------------------------------------------------
// searchPatterns — cross-library (Review Focus 1)
// ---------------------------------------------------------------------------

describe("searchPatterns: default source \"all\" merges both libraries", () => {
  it("no filters returns 21 biglist21 + 55 gassmann55, biglist side first and unchanged", () => {
    const results = searchPatterns({});
    expect(results).toHaveLength(BIGLIST_COUNT + GASSMANN_COUNT);
    const biglist = results.filter((p) => p.db_source === "biglist21");
    const gassmann = results.filter((p) => p.db_source === "gassmann55");
    expect(biglist).toHaveLength(BIGLIST_COUNT);
    expect(gassmann).toHaveLength(GASSMANN_COUNT);
    // Merge order: biglist21 first — the 21-lib semantics (order, fields,
    // first hit Freemium) are unchanged inside the merged result.
    expect(results.slice(0, BIGLIST_COUNT).every((p) => p.db_source === "biglist21")).toBe(true);
    expect(results[0]).toMatchObject({ db_source: "biglist21", model_id_name: "免費增值 (Freemium)" });
    // Every hit carries a db_source tag matching its shape.
    for (const p of results) {
      expect(["biglist21", "gassmann55"]).toContain(p.db_source);
      if (p.db_source === "gassmann55") {
        expect(p).toHaveProperty("pat_id");
        expect(p).toHaveProperty("dimension");
      } else {
        expect(p).toHaveProperty("model_id_name");
        expect(p).toHaveProperty("category");
      }
    }
  });

  it("legacy biglist21-only queries keep working under the default source", () => {
    // 剃刀: 2 biglist matches (+ any gassmann matches) — the razor pattern is present.
    const results = searchPatterns({ query: "剃刀" });
    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.some((p) => p.db_source === "biglist21" && p.model_id_name.includes("剃刀"))).toBe(true);
    // Category filters still pin the biglist side only (gassmann has no category).
    expect(searchPatterns({ category: "Revenue" })).toHaveLength(8);
  });
});

describe("searchPatterns: source filter", () => {
  it("source \"biglist21\" returns exactly the 21 legacy patterns", () => {
    const results = searchPatterns({ source: "biglist21" });
    expect(results).toHaveLength(BIGLIST_COUNT);
    for (const p of results) {
      expect(p.db_source).toBe("biglist21");
    }
  });

  it("source \"gassmann55\" returns exactly the 55 KB patterns", () => {
    const results = searchPatterns({ source: "gassmann55" });
    expect(results).toHaveLength(GASSMANN_COUNT);
    for (const p of results) {
      expect(p.db_source).toBe("gassmann55");
    }
  });
});

describe("searchPatterns: dimension filter (gassmann-only)", () => {
  it("dimension Who narrows gassmann55 to its 10 Who patterns", () => {
    const results = searchPatterns({ source: "gassmann55", dimension: "Who" });
    expect(results).toHaveLength(10);
    for (const p of results) {
      expect(p.db_source).toBe("gassmann55");
      expect(p.dimension).toBe("Who");
    }
  });

  it("dimension excludes the biglist21 side even under source \"all\"", () => {
    const results = searchPatterns({ dimension: "Why" });
    expect(results).toHaveLength(20); // Why dimension count in gassmann55.json
    for (const p of results) {
      expect(p.db_source).toBe("gassmann55");
    }
  });

  it("dimension combined with source \"biglist21\" matches nothing → 4002", () => {
    // dimension/pat_id filters apply only to gassmann55; a biglist-only
    // source with a gassmann-only filter can never match.
    expectToolError(4002, () => searchPatterns({ source: "biglist21", dimension: "Who" }));
  });
});

describe("searchPatterns: gassmann55 query semantics", () => {
  it("substring query matches name_zh + name_en + core_concept, case-insensitive", () => {
    const byNameEn = searchPatterns({ source: "gassmann55", query: "freemium" });
    expect(byNameEn.map((p) => (p.db_source === "gassmann55" ? p.pat_id : null))).toContain("PAT_18");
    const byNameZh = searchPatterns({ source: "gassmann55", query: "平價" });
    expect(byNameZh.map((p) => (p.db_source === "gassmann55" ? p.pat_id : null))).toContain("PAT_31");
  });

  it("no gassmann match → 4002 Pattern_NotFound (never [])", () => {
    expectToolError(4002, () => searchPatterns({ source: "gassmann55", query: "zzz-not-exist" }));
  });
});

describe("searchPatterns: unified decoupling_stage filter (ruling 2)", () => {
  it("stage filter matches both libraries via stage inclusion", () => {
    // biglist21: 5 patterns with decoupling_stage "Use"; gassmann55: 10 with
    // "Use" among their decoupling_stages → 15 merged hits.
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

  it("stage filter + gassmann dimension filter stay AND-combined", () => {
    const results = searchPatterns({ dimension: "Why", decoupling_stage: "Pay" });
    expect(results.length).toBeGreaterThan(0);
    for (const p of results) {
      expect(p.db_source).toBe("gassmann55");
      expect(p.dimension).toBe("Why");
      expect(p.decoupling_stages).toContain("Pay");
    }
  });
});

describe("searchPatterns: pat_id exact query (case-insensitive)", () => {
  it("returns a single gassmann hit carrying neighbors", () => {
    const results = searchPatterns({ pat_id: "PAT_01" });
    expect(results).toHaveLength(1);
    const hit = results[0] as PatternHit & { neighbors?: unknown };
    expect(hit.db_source).toBe("gassmann55");
    expect(hit).toMatchObject({ pat_id: "PAT_01", name_zh: "附加商業模式" });
    expect(hit.neighbors).toBeDefined();
    expect(hit.neighbors).toEqual({
      combines_well_with: [
        { pat_id: "PAT_31", name_zh: "平價服務模式", concept: lookupGassmann55("PAT_31")!.core_concept }
      ],
      opposite_to: [
        { pat_id: "PAT_15", name_zh: "固定費用模式", concept: lookupGassmann55("PAT_15")!.core_concept }
      ]
    });
  });

  it("lowercase pat_01 resolves to the same canonical PAT_01", () => {
    const results = searchPatterns({ pat_id: "pat_01" });
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ pat_id: "PAT_01" });
  });

  it("unknown pat_id → ToolError 4002 Pattern_NotFound", () => {
    const err = expectToolError(4002, () => searchPatterns({ pat_id: "PAT_99" }));
    expect(err.message).toBe("Pattern_NotFound");
  });

  it("pat_id takes precedence as a standalone exact query over source/dimension filters", () => {
    // Compatible combo: source names the card's own library.
    const compat = searchPatterns({ pat_id: "PAT_01", source: "gassmann55" });
    expect(compat).toHaveLength(1);
    expect(compat[0]).toMatchObject({ pat_id: "PAT_01", db_source: "gassmann55" });
    // Conflicting combo: pat_id still wins — the gassmann card is returned
    // even though source pins the biglist side (documented precedence).
    const conflict = searchPatterns({ pat_id: "PAT_01", source: "biglist21" });
    expect(conflict).toHaveLength(1);
    expect(conflict[0]).toMatchObject({ pat_id: "PAT_01", db_source: "gassmann55" });
    // dimension is ignored alongside pat_id (PAT_01 is a What card; a Who
    // filter could never match it, yet the exact lookup still returns it).
    const withDim = searchPatterns({ pat_id: "PAT_01", dimension: "Who" });
    expect(withDim).toHaveLength(1);
    expect(withDim[0]).toMatchObject({ pat_id: "PAT_01", dimension: "What" });
  });
});

describe("searchPatterns: category is biglist-only", () => {
  it("category filter under source \"all\" excludes the gassmann side", () => {
    const results = searchPatterns({ category: "Platform" });
    expect(results).toHaveLength(5);
    for (const p of results) {
      expect(p.db_source).toBe("biglist21");
      expect(p.category).toBe("Platform");
    }
  });

  it("category \"ALL\" is the wildcard → full cross-library merge", () => {
    expect(searchPatterns({ category: "ALL" })).toHaveLength(BIGLIST_COUNT + GASSMANN_COUNT);
  });
});

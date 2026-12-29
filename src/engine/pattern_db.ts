/**
 * pattern_db.ts — 商業模式知識庫引擎 (Task 4 + Task 2 Phase B cross-library).
 *
 * Data sources:
 *   - src/data/patterns.json — 21 patterns transcribed from
 *     ideas/MCP AI 代理專用：完整商業模式大清單與規劃 Schema.md §二, shaped into the
 *     9-field schema of §一 (model_id_name, category, core_logic, decoupling_stage,
 *     representative_companies, revenue_cost_structure, key_success_factors,
 *     risk_implementation_barriers, mcp_prompt_trigger). Categories mapped per the
 *     Task 4 brief: #1-8 Revenue, #9-13 Platform, #14-17 Operation, #18-21 Strategy;
 *     decoupling_stage mapped from each pattern's 脫鉤節點 prose onto the 5-value
 *     CVC enum. NOTE: risk_implementation_barriers has no per-pattern bullet in the
 *     source 大清單 — those entries are synthesized (grounded in each pattern's own
 *     logic/成功要素), the one field not transcribed verbatim.
 *   - src/data/gassmann55.json — the Gassmann 55-Model KB (Task 1): 55 patterns
 *     with pat_id/name_zh/name_en/dimension/core_concept/representative_companies/
 *     decoupling_stages/edges{combines_well_with,opposite_to,evolved_from}.
 *
 * Search semantics (Task 2, plan Global Constraints + controller rulings):
 *   - source "biglist21" | "gassmann55" | "all" (default "all"): under "all" both
 *     libraries are searched and merged, biglist21 first, every hit tagged
 *     db_source. The legacy biglist21 side keeps its Task 4 semantics (order,
 *     fields, first hit 免費增值 Freemium).
 *   - category filter is biglist-only (an explicit non-ALL category excludes the
 *     gassmann side); dimension/pat_id filters are gassmann-only (they exclude the
 *     biglist side — ruling 3).
 *   - decoupling_stage is unified across both libraries (ruling 2): biglist21
 *     patterns match via their single decoupling_stage; gassmann55 patterns match
 *     if the value appears in their decoupling_stages.
 *   - query substring-matches (case-insensitive, trimmed): biglist21 side over
 *     model_id_name + core_logic + mcp_prompt_trigger; gassmann55 side over
 *     name_zh + name_en + core_concept.
 *   - pat_id is an exact, case-insensitive, trim-aware lookup that returns the
 *     single matching card carrying resolved `neighbors` (ruling 5). It takes
 *     precedence as a standalone exact query: when present, source/category/
 *     dimension filters are ignored — even a conflicting source (e.g.
 *     "biglist21") still returns the gassmann card.
 *   - Filters combine with AND. An empty result set throws
 *     ToolError(4002, "Pattern_NotFound") — per Review Focus #3 an empty result
 *     is an error, never `[]`.
 *
 * JSON loading: tsconfig has no resolveJsonModule and `tsc` does not copy .json
 * files into dist/, so the data files are read with fs at call time. Two relative
 * candidates cover both run layouts: src/engine → src/data (vitest/tsx) and
 * dist/engine → repo-root src/data (compiled `node dist/index.js`).
 */

import { existsSync, readFileSync } from "node:fs";
import type { CATEGORY, CVC_STAGE, DIMENSION } from "../schema/bm_schemas.js";
import { ToolError } from "./errors.js";

/** The four categories a pattern can carry — CATEGORIES minus the input-only "ALL" wildcard. */
export type PatternCategory = Exclude<CATEGORY, "ALL">;

/** Which library a hit came from. */
export type DbSource = "biglist21" | "gassmann55";

/** One business-model pattern: the 9 standardized fields of 大清單 §一. */
export interface Pattern {
  model_id_name: string;
  category: PatternCategory;
  core_logic: string;
  decoupling_stage: CVC_STAGE;
  representative_companies: string[];
  revenue_cost_structure: string;
  key_success_factors: string[];
  risk_implementation_barriers: string[];
  mcp_prompt_trigger: string;
}

/** Edge id lists of a Gassmann 55-Model card (ids are PAT_NN strings). */
export interface GassmannEdges {
  combines_well_with: string[];
  opposite_to: string[];
  evolved_from: string[];
}

/** One Gassmann 55-Model KB pattern (src/data/gassmann55.json, Task 1). */
export interface GassmannPattern {
  pat_id: string;
  name_zh: string;
  name_en: string;
  dimension: DIMENSION;
  core_concept: string;
  representative_companies: string[];
  decoupling_stages: CVC_STAGE[];
  edges: GassmannEdges;
}

/** biglist21 hit: the legacy Pattern plus its source tag. */
export type BiglistPatternHit = Pattern & { db_source: "biglist21" };

/** gassmann55 hit: the KB card plus its source tag. */
export type GassmannPatternHit = GassmannPattern & { db_source: "gassmann55" };

/** A pattern hit returned by searchPatterns, tagged with its source library. */
export type PatternHit = BiglistPatternHit | GassmannPatternHit;

/** Resolved neighbor reference for a Gassmann card (concept = core_concept, ruling 5). */
export interface NeighborRef {
  pat_id: string;
  name_zh: string;
  concept: string;
}

/** Resolved neighbors of a Gassmann card. Empty lists are allowed, not errors. */
export interface PatternNeighbors {
  combines_well_with: NeighborRef[];
  opposite_to: NeighborRef[];
}

/** searchPatterns result: a source-tagged hit; pat_id-exact hits also carry `neighbors`. */
export type PatternSearchResult = PatternHit & { neighbors?: PatternNeighbors };

/** Filters accepted by searchPatterns; shape-compatible with PatternSearchInput (bm_schemas.ts). */
export interface PatternSearchFilters {
  query?: string;
  /** Exact category, or "ALL"/undefined for no category filter (biglist-only). */
  category?: CATEGORY;
  decoupling_stage?: CVC_STAGE;
  /** Library selection; defaults to "all" (cross-library merge). */
  source?: "biglist21" | "gassmann55" | "all";
  /** Gassmann-only dimension filter — excludes the biglist21 side. */
  dimension?: DIMENSION;
  /** Exact Gassmann card id (case-insensitive) — single-result path with neighbors. */
  pat_id?: string;
}

function readDataFile(fileName: string): unknown {
  // Candidate 1: sibling data dir (src/engine → src/data; also dist/engine → dist/data
  // if a future build ever copies the JSON). Candidate 2: repo-root src/data, which
  // is where the file actually lives when running the tsc build from dist/engine.
  // Candidate 3: repo-root src/data relative to bin/ — the committed
  // zero-dependency bundle layout (v1.6 Task D): `pi install` clones the full
  // repo, so the git-tracked src/data/*.json is always present next to
  // bin/tshaipau-mcp.mjs.
  const fromModule = new URL(`../data/${fileName}`, import.meta.url);
  const fromRepoRoot = new URL(`../../src/data/${fileName}`, import.meta.url);
  const fromBundle = new URL(`../src/data/${fileName}`, import.meta.url);
  const candidates = [fromModule, fromRepoRoot, fromBundle];
  const url = candidates.find((candidate) => existsSync(candidate)) ?? fromRepoRoot;
  return JSON.parse(readFileSync(url, "utf8"));
}

/** Loads the full biglist21 knowledge base (21 patterns, source order). */
export function loadPatterns(): Pattern[] {
  const data = readDataFile("patterns.json");
  if (!Array.isArray(data)) {
    throw new Error("patterns.json must contain a JSON array of pattern objects");
  }
  // Field-level integrity is pinned by tests/pattern_db.test.ts (the data file
  // is build-time content, not user input); the engine stays a thin reader.
  return data as Pattern[];
}

/**
 * Loads the full Gassmann 55-Model KB (55 cards, source order).
 * Reusable helper: Task 3 (edge-driven recombination) consumes this directly.
 */
export function loadGassmann55(): GassmannPattern[] {
  const data = readDataFile("gassmann55.json") as { patterns?: unknown };
  if (!data || !Array.isArray(data.patterns)) {
    throw new Error("gassmann55.json must contain a top-level \"patterns\" array");
  }
  return data.patterns as GassmannPattern[];
}

/**
 * Exact pat_id lookup, case-insensitive and trim-aware ("pat_18"/" PAT_18 " both
 * resolve PAT_18). Returns undefined for unknown ids — callers map that to
 * ToolError(4002, "Pattern_NotFound"). Reusable helper for Task 3.
 */
export function lookupGassmann55(patId: string): GassmannPattern | undefined {
  const key = patId.trim().toLowerCase();
  if (!key) {
    return undefined;
  }
  return loadGassmann55().find((p) => p.pat_id.toLowerCase() === key);
}

/**
 * Resolves a card's combines_well_with/opposite_to edge ids onto
 * {pat_id, name_zh, concept} references (concept = core_concept, ruling 5).
 * Unresolvable ids are skipped defensively — Task 1's tests pin that every edge
 * target exists, so this never silently drops a real neighbor in practice.
 * Empty edge lists yield empty arrays (allowed, not an error).
 * `kb` defaults to loadGassmann55() and may be passed to avoid a re-read.
 */
export function getPatternNeighbors(
  pattern: GassmannPattern,
  kb: GassmannPattern[] = loadGassmann55()
): PatternNeighbors {
  const byId = new Map(kb.map((p) => [p.pat_id.toLowerCase(), p]));
  const resolve = (ids: string[]): NeighborRef[] => {
    const refs: NeighborRef[] = [];
    for (const id of ids) {
      const target = byId.get(id.trim().toLowerCase());
      if (!target) {
        continue;
      }
      refs.push({ pat_id: target.pat_id, name_zh: target.name_zh, concept: target.core_concept });
    }
    return refs;
  };
  return {
    combines_well_with: resolve(pattern.edges.combines_well_with),
    opposite_to: resolve(pattern.edges.opposite_to)
  };
}

/**
 * Cross-library search (Task 2). Under the default source "all" both libraries
 * are searched and merged (biglist21 first); source/dimension/pat_id/category
 * select per the ruling semantics documented in the module docblock. Filters
 * combine with AND. Throws ToolError(4002, "Pattern_NotFound") when nothing
 * matches — callers must not treat that as an empty list.
 */
export function searchPatterns(filters: PatternSearchFilters = {}): PatternSearchResult[] {
  // pat_id: exact case-insensitive lookup takes priority — single-result path.
  if (filters.pat_id !== undefined) {
    const pattern = lookupGassmann55(filters.pat_id);
    if (!pattern) {
      throw new ToolError(4002, "Pattern_NotFound");
    }
    const hit: PatternSearchResult = {
      ...pattern,
      db_source: "gassmann55",
      neighbors: getPatternNeighbors(pattern)
    };
    return [hit];
  }

  const source = filters.source ?? "all";
  const hasGassmannFilter = filters.dimension !== undefined;
  // category pins the biglist side; dimension/pat_id pin the gassmann side.
  const includeBiglist = (source === "all" || source === "biglist21") && !hasGassmannFilter;
  const categoryGiven = filters.category !== undefined && filters.category !== "ALL";
  const includeGassmann =
    (source === "all" || source === "gassmann55") && !categoryGiven;

  const results: PatternSearchResult[] = [];

  if (includeBiglist) {
    let biglist: PatternSearchResult[] = loadPatterns().map((p) => ({
      ...p,
      db_source: "biglist21"
    }));
    if (categoryGiven) {
      biglist = biglist.filter((p) => (p as BiglistPatternHit).category === filters.category);
    }
    if (filters.decoupling_stage !== undefined) {
      // Ruling 2: biglist21 patterns carry a single decoupling_stage.
      biglist = biglist.filter(
        (p) => (p as BiglistPatternHit).decoupling_stage === filters.decoupling_stage
      );
    }
    results.push(...biglist);
  }

  if (includeGassmann) {
    let gassmann: PatternSearchResult[] = loadGassmann55().map((p) => ({
      ...p,
      db_source: "gassmann55"
    }));
    if (filters.dimension !== undefined) {
      gassmann = gassmann.filter((p) => (p as GassmannPatternHit).dimension === filters.dimension);
    }
    if (filters.decoupling_stage !== undefined) {
      // Ruling 2: unified stage filter — inclusion across decoupling_stages.
      const stage = filters.decoupling_stage;
      gassmann = gassmann.filter((p) => (p as GassmannPatternHit).decoupling_stages.includes(stage));
    }
    results.push(...gassmann);
  }

  const query = filters.query?.trim().toLowerCase();
  let filtered = results;
  if (query) {
    filtered = results.filter((p) => {
      const text =
        p.db_source === "biglist21"
          ? `${p.model_id_name}\n${p.core_logic}\n${p.mcp_prompt_trigger}`
          : `${p.name_zh}\n${p.name_en}\n${p.core_concept}`;
      return text.toLowerCase().includes(query);
    });
  }

  if (filtered.length === 0) {
    // Review Focus #3: empty result is a spec error, not `[]`.
    throw new ToolError(4002, "Pattern_NotFound");
  }
  return filtered;
}

/**
 * pattern_db.ts — 商業模式知識庫引擎 (Task 4).
 *
 * Data: src/data/patterns.json — 21 patterns transcribed from
 * ideas/MCP AI 代理專用：完整商業模式大清單與規劃 Schema.md §二, shaped into the
 * 9-field schema of §一 (model_id_name, category, core_logic, decoupling_stage,
 * representative_companies, revenue_cost_structure, key_success_factors,
 * risk_implementation_barriers, mcp_prompt_trigger). Categories mapped per the
 * Task 4 brief: #1-8 Revenue, #9-13 Platform, #14-17 Operation, #18-21 Strategy;
 * decoupling_stage mapped from each pattern's 脫鉤節點 prose onto the 5-value
 * CVC enum. NOTE: risk_implementation_barriers has no per-pattern bullet in the
 * source 大清單 — those entries are synthesized (grounded in each pattern's own
 * logic/成功要素), the one field not transcribed verbatim.
 *
 * Search semantics (Task 4 brief):
 *   - category / decoupling_stage filter by exact enum value; category "ALL"
 *     (an input-only wildcard in CATEGORIES) and an empty/blank query act as
 *     "no filter".
 *   - query substring-matches (case-insensitive, trimmed) against
 *     model_id_name + core_logic + mcp_prompt_trigger.
 *   - Filters combine with AND. An empty result set throws
 *     ToolError(4002, "Pattern_NotFound") — per Review Focus #3 an empty result
 *     is an error, never `[]`.
 *
 * JSON loading: tsconfig has no resolveJsonModule and `tsc` does not copy .json
 * files into dist/, so the data file is read with fs at call time. Two relative
 * candidates cover both run layouts: src/engine → src/data (vitest/tsx) and
 * dist/engine → repo-root src/data (compiled `node dist/index.js`).
 */

import { existsSync, readFileSync } from "node:fs";
import type { CATEGORY, CVC_STAGE } from "../schema/bm_schemas.js";
import { ToolError } from "./errors.js";

/** The four categories a pattern can carry — CATEGORIES minus the input-only "ALL" wildcard. */
export type PatternCategory = Exclude<CATEGORY, "ALL">;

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

/** Filters accepted by searchPatterns; shape-compatible with PatternSearchInput (bm_schemas.ts). */
export interface PatternSearchFilters {
  query?: string;
  /** Exact category, or "ALL"/undefined for no category filter. */
  category?: CATEGORY;
  decoupling_stage?: CVC_STAGE;
}

function readPatternsFile(): unknown {
  // Candidate 1: sibling data dir (src/engine → src/data; also dist/engine → dist/data
  // if a future build ever copies the JSON). Candidate 2: repo-root src/data, which
  // is where the file actually lives when running the tsc build from dist/engine.
  const fromModule = new URL("../data/patterns.json", import.meta.url);
  const fromRepoRoot = new URL("../../src/data/patterns.json", import.meta.url);
  const url = existsSync(fromModule) ? fromModule : fromRepoRoot;
  return JSON.parse(readFileSync(url, "utf8"));
}

/** Loads the full pattern knowledge base (21 patterns, source order). */
export function loadPatterns(): Pattern[] {
  const data = readPatternsFile();
  if (!Array.isArray(data)) {
    throw new Error("patterns.json must contain a JSON array of pattern objects");
  }
  // Field-level integrity is pinned by tests/pattern_db.test.ts (the data file
  // is build-time content, not user input); the engine stays a thin reader.
  return data as Pattern[];
}

/**
 * Filters the KB by category / decoupling_stage and (optionally) a case-
 * insensitive query substring over model_id_name + core_logic +
 * mcp_prompt_trigger. Throws ToolError(4002, "Pattern_NotFound") when nothing
 * matches — callers must not treat that as an empty list.
 */
export function searchPatterns(filters: PatternSearchFilters = {}): Pattern[] {
  let results = loadPatterns();

  if (filters.category !== undefined && filters.category !== "ALL") {
    results = results.filter((p) => p.category === filters.category);
  }
  if (filters.decoupling_stage !== undefined) {
    results = results.filter((p) => p.decoupling_stage === filters.decoupling_stage);
  }

  const query = filters.query?.trim().toLowerCase();
  if (query) {
    results = results.filter((p) =>
      `${p.model_id_name}\n${p.core_logic}\n${p.mcp_prompt_trigger}`.toLowerCase().includes(query)
    );
  }

  if (results.length === 0) {
    // Review Focus #3: empty result is a spec error, not `[]`.
    throw new ToolError(4002, "Pattern_NotFound");
  }
  return results;
}
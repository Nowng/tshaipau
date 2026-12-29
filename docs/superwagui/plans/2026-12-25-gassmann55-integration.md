# Gassmann 55-Model KB Integration Plan (v1.1 scope)

> **For agentic workers:** Use the superwagui workflow (spwg pipeline + test-driven-development skill, task-by-task with independent review) to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate the 55-pattern Gassmann knowledge base (with its graph edges) into `bm-orchestrator-server` as a second KB source alongside the existing 21-pattern list, and make it usable in agent conversations: source/dimension-filtered cross-library search with `neighbors` on single-pattern queries, a new `bm_pattern_neighbors` tool, edge-driven recombination with `proposed_canvas_diffs` output, CVC decoupling-stage bridging, epicenter→4D mapping with real PAT ids, and a `bm_pattern_browse` prompt.

**Architecture:** Data is parsed once from Markdown by `scripts/parse-gassmann55.mjs` into `src/data/gassmann55.json` (loaded at call time via fs, same pattern as `patterns.json`). Search/recombine engines in `src/engine/pattern_db.ts` / `recombination.ts` gain additive, backward-compatible parameters. Schema additions in `src/schema/bm_schemas.ts`. New tool + prompt registered in `src/handlers/tools.ts` / `prompts.ts`.

**Source of truth:** `ideas/MCP 專用 55 種經典商業模式知識庫與知識圖譜 (55 Business Model Knowledge Base & Graph).md` (55 pattern cards `#### N. PAT_XX_NAME`, fields: 中文名稱/英文名稱/4D 維度 (Who/What/How/Why)/核心概念/代表企業/optional 圖譜關係 edges). Parent-agent decisions (2026-12-25) amend the original plan; this plan file records them.

**Spec:** v1.0.0 spec remains authoritative for server behavior (error codes, session semantics). This plan is additive.

## Global Constraints

- **Backward compatibility:** existing `bm_pattern_search` behavior on the 21-pattern library must not change (substring query over `model_id_name + core_logic + mcp_prompt_trigger`, exact enum filters, AND-combined, empty result → `ToolError(4002, "Pattern_NotFound")`, never `[]`). All new parameters are optional.
- **Server version stays `"1.0.0"`** (spec §二; pinned by `tests/server.test.ts`). Do not bump.
- **Error codes:** unknown/invalid `pat_id` → `4002 Pattern_NotFound`; schema-invalid input → JSON-RPC `-32602` (zod). No new error codes.
- **`db_source` tag:** every pattern object returned by search/browse carries `db_source: "gassmann55" | "biglist21"`.
- **`source` filter default is `"all"`** (cross-library). Values: `"biglist21" | "gassmann55" | "all"`.
- **55-card count is authoritative:** source category headers sum to 51 (11+14+18+8) but the file contains 55 `####` pattern cards — parse by cards and report the discrepancy in the commit message; never "fix" by dropping cards.
- **Source-file quirks:** Markdown escapes underscores (`PAT\_31`) — parser must normalize. Some cards have no 圖譜關係 line — edges may be empty. Edge targets must all resolve to existing PAT ids.
- **CVC bridge:** each gassmann55 pattern gets `decoupling_stages: CVC_STAGE[]` (1–2 values, exact enum `Evaluate|Choose|Pay|Use|Dispose`) derived from its core concept; examples mandated by parent agent: PAT_01 (Add-on) → includes `Choose` and `Pay`; PAT_18 (Freemium) → includes `Evaluate` and `Pay`. Mapping table lives in the parser data and is committed.
- **Bidirectional edge symmetry:** parser validates and auto-symmetrizes `COMBINES_WELL_WITH` and `OPPOSITE_TO` (if A lists B, B lists A); `EVOLVED_FROM` stays directional. Repair events are logged to stdout by the script.
- **Language convention:** all new user-facing strings (tool descriptions, prompt text, error messages) and docs in 繁體中文; code comments may be Chinese; README stays bilingual.
- **Tests:** vitest, strict TDD (failing test first). Full suite (currently 216 tests) must stay green after every task.
- **No subagents inside implementer runs.**

## Review Focus

1. Cross-library search with `source`/`dimension` filters returns correct subsets; default `"all"` unchanged 21-lib semantics. (Task 2.)
2. `pat_id` single-pattern query result carries `neighbors` with names + one-line concepts; unknown pat_id → 4002. (Task 2.)
3. Edge-driven recombine: `OPPOSITE_TO` pair → adversarial path, `COMBINES_WELL_WITH` pair → synergy path, both report which edge drove the recombination; `proposed_canvas_diffs` items are shaped for `bm_canvas_update_block` (block key from BLOCK_KEYS enum, items `{ text, tags? }`). (Task 3.)
4. `bm_epicenter_ideation` maps epicenter→4D dimension (Customer-driven→Who, Offer-driven→What, Resource-driven→How, Finance-driven→Why, Multiple-epicenter-driven→all) and `pattern_refs` are real PAT ids present in gassmann55.json. (Task 3.)
5. Parser: 55 cards, every edge target exists, symmetry repaired, CVC mapping complete; script re-run is idempotent (same JSON). (Task 1.)

---

### Task 1: Parser script + gassmann55.json data (Phase A)

**Files:**
- Create: `scripts/parse-gassmann55.mjs`, `src/data/gassmann55.json` (generated), `tests/parser.test.ts`
- Modify: none

**Interfaces:**
- Produces `src/data/gassmann55.json`: `{ patterns: GassmannPattern[] }` where
  `GassmannPattern = { pat_id: string ("PAT_XX" zero-padded 2-digit), name_zh: string, name_en: string, dimension: "Who"|"What"|"How"|"Why", core_concept: string, representative_companies: string[], decoupling_stages: string[] (1–2 CVC values), edges: { combines_well_with: string[], opposite_to: string[], evolved_from: string[] } }`.
- `scripts/parse-gassmann55.mjs` exports nothing; CLI: `node scripts/parse-gassmann55.mjs` reads the ideas file, writes `src/data/gassmann55.json`, prints validation report (card count, edge stats, symmetry repairs, CVC mapping coverage).

- [ ] **Step 1: Failing tests** `tests/parser.test.ts` (import the generated JSON + run the script via child_process into a temp dir or import a pure `parse()` helper exported from the script): assert 55 patterns; every `pat_id` unique and matches `/^PAT_\d{2}$/`; every edge target id exists in the file; `combines_well_with`/`opposite_to` symmetric; every `decoupling_stages` non-empty and within CVC enum; dimensions within the 4 values.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement parser.** Extract `#### N. PAT_XX_NAME` cards; unescape `\_`; map fields; apply CVC mapping table (write explicit per-pattern mapping in the script, derived from 核心概念 — which value-chain stage it decouples: Evaluate=試用/評估/比較, Choose=選擇/組合/加購, Pay=付款/定價/金融, Use=使用/ consumption/運行, Dispose=除役/回收/二手); symmetrize edges; validate; write JSON (stable key order, 2-space indent).
- [ ] **Step 4: Run script, verify report** (55 cards; log the 51-vs-55 header discrepancy; list symmetry repairs).
- [ ] **Step 5: Run tests, verify PASS; full suite green.**
- [ ] **Step 6: Commit** `feat(kb): parse 55-model Gassmann KB to src/data/gassmann55.json with CVC bridge + edge symmetry (note 51-vs-55 header discrepancy)`

### Task 2: Search extension + `bm_pattern_neighbors` tool (Phase B)

**Files:**
- Modify: `src/schema/bm_schemas.ts`, `src/engine/pattern_db.ts`, `src/handlers/tools.ts`
- Test: `tests/pattern_search_ext.test.ts` (new), `tests/tools.test.ts` (extend)

**Interfaces:**
- `patternSearchInput` gains optional: `source: z.enum(["biglist21","gassmann55","all"]).default("all")`, `dimension: z.enum(["Who","What","How","Why"]).optional()`, `pat_id: z.string().optional()`.
- Every returned pattern object gains `db_source: "biglist21" | "gassmann55"`.
- gassmann55 search semantics: substring query over `name_zh + name_en + core_concept`; `dimension` exact filter; when `source`/`dimension`/`pat_id` given, biglist21 entries are excluded unless `source: "all"` without dimension/pat_id filters (ruling: dimension/pat_id filters apply only to gassmann55; with `source:"all"` and no dimension/pat_id, both libraries searched and merged).
- `pat_id` exact query (case-insensitive): single result; result carries `neighbors: { combines_well_with: { pat_id, name_zh, concept }[], opposite_to: { pat_id, name_zh, concept }[] }`; unknown id → `4002 Pattern_NotFound`.
- New tool `bm_pattern_neighbors(pat_id: string)`: returns the pattern (full fields + db_source) + neighbors (same shape as above). Empty neighbor lists allowed (not an error); unknown pat_id → 4002.
- biglist21 patterns get `decoupling_stages: [decoupling_stage]` internally for unified filtering when `decoupling_stage` filter is combined with gassmann55 results (filter matches if pattern's stages include the value).

- [ ] **Step 1: Failing tests** per Review Focus 1–2 (cross-library subset counts, default unchanged behavior, db_source tags on every result, pat_id neighbors, unknown pat_id 4002, neighbors tool happy + error paths).
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** schema + engine + handler + tool registration (Chinese tool description per Language convention).
- [ ] **Step 4: Run tests, verify PASS; full suite green.**
- [ ] **Step 5: Commit** `feat(kb): cross-library pattern search (source/dimension/pat_id + db_source tags) and bm_pattern_neighbors tool`

### Task 3: Edge-driven recombine + canvas diffs + epicenter mapping (Phase C)

**Files:**
- Modify: `src/engine/recombination.ts`, `src/schema/bm_schemas.ts`, `src/handlers/tools.ts`
- Test: `tests/recombine_ext.test.ts` (new), `tests/epicenter.test.ts` (extend or new)

**Interfaces:**
- `patternRecombineInput.base_pattern_ids` accepts 21-lib names/ids AND `PAT_XX` ids (mixed allowed). Resolution order: exact PAT id → gassmann; else substring/exact → biglist21; unresolved → `4002 Pattern_NotFound` naming the bad id.
- Recombine result gains: `edge_type: "opposite" | "synergy" | "none" | null` (null when a biglist21 pattern is involved), `edge_driven: boolean`, and `proposed_canvas_diffs: { block: BLOCK_KEYS, action: "ADD", items: { text: string, tags?: string[] }[] }[]` — concrete suggestions targeting VALUE_PROPOSITION / REVENUE_STREAMS / KEY_RESOURCES / KEY_PARTNERS / COST_STRUCTURE derived from the patterns' 核心概念/revenue fields. Diffs must be shaped so an agent can pass them straight to `bm_canvas_update_block`.
- `bm_epicenter_ideation`: epicenter→dimension mapping (Customer-driven→Who, Offer-driven→What, Resource-driven→How, Finance-driven→Why, Multiple-epicenter-driven→all four); `pattern_refs` in the result become real `PAT_XX` ids from gassmann55.json (top matches by dimension + query relevance, include `name_zh` and `representative_companies` alongside).
- Existing behavior preserved when no PAT ids are passed (21-lib recombine output unchanged apart from the added fields).

- [ ] **Step 1: Failing tests** per Review Focus 3–4 (adversarial vs synergy path detection from real edges in gassmann55.json — pick pairs by reading the JSON; mixed-library 4002 on bad id; diffs block keys valid + items non-empty; epicenter mapping covers all 5 values; pattern_refs exist in data).
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run tests, verify PASS; full suite green.**
- [ ] **Step 5: Commit** `feat(kb): edge-driven recombination with proposed_canvas_diffs; epicenter→4D mapping with real PAT refs`

### Task 4: `bm_pattern_browse` prompt + docs/skills update (Phase D)

**Files:**
- Modify: `src/handlers/prompts.ts`, `README.md`, `skills/*/SKILL.md` (as relevant: recombine/ideation/storyboard skills)
- Test: `tests/prompts_ext.test.ts` (new or extend)

**Interfaces:**
- New prompt `bm_pattern_browse` (optional arg `dimension: Who|What|How|Why`): renders an index table of the 55 patterns (`PAT_XX | 中文名 | 英文名 | 維度 | 一句概念`) so the agent can cite patterns by id in conversation; with `dimension`, filters the table.
- `bm_pivot_strategy` prompt content gains a recombination hint: prefer pattern pairs linked by graph edges (COMBINES_WELL_WITH / OPPOSITE_TO) when proposing pivots.
- README: tool count 13→14, prompts 3→4, new tool/prompt rows, usage example referencing PAT ids + `proposed_canvas_diffs` one-key write-back flow.
- Skills: update the recombine skill to teach browse→search/recombine→canvas diff write-back; update ideation skill for epicenter→PAT refs. 繁體中文 content.

- [ ] **Step 1: Failing tests** (prompt list includes `bm_pattern_browse`; rendered content contains all 55 PAT ids when no filter; dimension filter narrows; pivot prompt mentions edge-driven recombination).
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** prompt + docs.
- [ ] **Step 4: Run tests, verify PASS; full suite green; opencc s2tw check on touched docs → zero simplified.**
- [ ] **Step 5: Commit** `feat(kb): bm_pattern_browse prompt, edge-driven pivot hints, README + skills update`
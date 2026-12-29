# BM Orchestrator MCP Server v1.0.0 Implementation Plan

> **For agentic workers:** Use the superwagui workflow (spwg pipeline + test-driven-development skill, task-by-task with independent review) to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `bm-orchestrator-server` — a stateful MCP server (stdio) exposing 13 business-model tools, 9-block canvas session state, a 21-pattern knowledge base, and financial simulation, per Spec v1.0.0.

**Architecture:** TypeScript MCP server using `@modelcontextprotocol/sdk` (stdio transport). Thin handler layer (`src/handlers/`) delegates to pure engine modules (`src/engine/`): session store, canvas manager, pattern DB, simulator, hypothesis/storyboard. Zod schemas in `src/schema/` validate every tool input. Sessions are in-memory with `bmsess_<uuidv4>` handles and 24h TTL.

**Tech Stack:** TypeScript (Node 18+), `@modelcontextprotocol/sdk`, `zod`, `vitest`.

**Spec:** `ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md` (authoritative). Supporting knowledge: `ideas/MCP AI 代理專用：完整商業模式大清單與規劃 Schema.md` (21 patterns, 9-field schema), `ideas/MCP 專用商業模式財務機制、指標與創投審查規範….md` (formulas/benchmarks), `ideas/MCP 專用商業模式理論與核心框架庫….md` (9 blocks, integrity rules), Skills 1–4 (tool workflows). Store specs: `specs/requirements/*.md`, `specs/design/*.md`, `specs/impl/*.md`.

## Global Constraints

- Server name `"bm-orchestrator-server"`, version `"1.0.0"` (Spec §二).
- Session handle format: `bmsess_<uuidv4>`, opaque string; TTL 24h; expired → error `4003 Session_Expired` (Spec §三).
- Error codes: JSON-RPC standard `-32600/-32601/-32602/-32603` plus custom `4001 Canvas_Logic_Conflict`, `4002 Pattern_NotFound`, `4003 Session_Expired` (Spec §五).
- Canvas blocks enum (9): `CS, VP, CH, CR, RS, KR, KA, KP, CS_COST` — 9 blocks with cost structure distinct from customer segments (Spec §四; note both 目標客群 and 成本結構 abbreviate to CS in source docs — use `CUSTOMER_SEGMENTS, VALUE_PROPOSITION, CHANNELS, CUSTOMER_RELATIONSHIPS, REVENUE_STREAMS, KEY_RESOURCES, KEY_ACTIVITIES, KEY_PARTNERS, COST_STRUCTURE` as block keys to avoid collision).
- Integrity audit three rules (框架庫 §一.2): every VP links ≥1 CS; every RS supported by VP+CH; every KA/KR has matching cost factor in COST_STRUCTURE → violation throws `4001 Canvas_Logic_Conflict`.
- `bm_epicenter_ideation` epicenter enum has **5** values (incl. `Multiple-epicenter-driven`, per store decision bm-dd-epicenter-5th).
- `bm_scenario_stress_test` scenario_type enum has **6** UPPER_SNAKE_CASE values (`COMPETITOR_PRICE_WAR / SUPPLY_CHAIN_SHOCK / CUSTOMER_CHURN_SPIKE / REGULATORY_RESTRICTION / FREE_SUBSTITUTE_LAUNCH / DECOUPLING_BREACH`, incl. `DECOUPLING_BREACH`; enum renamed per store decision bm-dd-scenario-enum 2026-12-25, replacing the original CamelCase names).
- Financial benchmarks: `LTV/CAC ≥ 3.0`, `CAC Payback < 12 months`; `LTV = ARPU × GrossMargin% / churn`; `Payback = CAC / (ARPU × GrossMargin%)` (財務機制 §二).
- Pattern KB: 21 patterns, 9 fields each (`model_id_name, category, core_logic, decoupling_stage, representative_companies, revenue_cost_structure, key_success_factors, risk_implementation_barriers, mcp_prompt_trigger`); categories `Revenue | Platform | Operation | Strategy`; stages `Evaluate | Choose | Pay | Use | Dispose` (大清單 §一/§二).
- Tool input validation via zod; invalid input → JSON-RPC `-32602 Invalid params` (Spec §五).
- Tests: vitest; every tool has at least happy-path + failure-path tests.

## Review Focus

Inputs the spec implies but tests must pin:
1. Expired/unknown session handle on every stateful tool → `4003`, never a crash or silent new session. (Pinned in Task 2, 3.)
2. `bm_canvas_update_block` REMOVE of nonexistent item / action on empty block → `4001` or documented no-op behavior, not unhandled error. (Task 3.)
3. `bm_pattern_search` with no matches → `4002 Pattern_NotFound` (empty result is an error per spec, not `[]`). (Task 4.)
4. `bm_simulation_run` with `arpu ≤ 0` or negative inputs → `-32602` validation error. (Task 7.)
5. `bm_sensitivity_analysis` default `trials=1000` deterministic given fixed seed — reproducibility test. (Task 7.)
6. Zero-churn edge case in LTV formula (churn=0 → Infinity guard). (Task 6.)

---

### Task 1: Project scaffolding + MCP server skeleton

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `src/server.ts`, `src/index.ts`
- Test: `tests/server.test.ts`

**Interfaces:**
- Produces: `src/server.ts` exports `createServer(): McpServer` (SDK server named `bm-orchestrator-server` v1.0.0); `src/index.ts` runs stdio transport. Later tasks import `createServer` and register handlers.

- [ ] **Step 1: git init + scaffolding.** `git init`; create package.json (name `bm-orchestrator-server`, version `1.0.0`, type `module`, scripts `build`/`test`/`start`), tsconfig (strict, NodeNext, outDir `dist`), vitest.config.ts. `npm i @modelcontextprotocol/sdk zod && npm i -D typescript vitest @types/node`.
- [ ] **Step 2: Write failing test** `tests/server.test.ts`: server instance exists, `server.serverInfo.name === "bm-orchestrator-server"` and version `"1.0.0"`.
- [ ] **Step 3: Run test, verify FAIL.** `npx vitest run tests/server.test.ts`
- [ ] **Step 4: Implement** `src/server.ts` + `src/index.ts` per Interfaces.
- [ ] **Step 5: Run test, verify PASS.**
- [ ] **Step 6: Commit** `git add -A && git commit -m "feat: scaffold bm-orchestrator-server v1.0.0"`

### Task 2: Schemas + session engine

**Files:**
- Create: `src/schema/bm_schemas.ts`, `src/engine/session.ts`, `src/engine/errors.ts`
- Test: `tests/schema.test.ts`, `tests/session.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `errors.ts`: `class ToolError extends Error { constructor(public code: 4001|4002|4003, message: string) }`
  - `bm_schemas.ts` enums & zod schemas: `BLOCK_KEYS` (9 keys per Global Constraints), `CANVAS_ACTIONS = ["ADD","REPLACE_ALL","REMOVE"]`, `CATEGORIES = ["Revenue","Platform","Operation","Strategy","ALL"]`, `CVC_STAGES = ["Evaluate","Choose","Pay","Use","Dispose"]`, `EPICENTERS = ["Resource-driven","Offer-driven","Customer-driven","Finance-driven","Multiple-epicenter-driven"]`, `SCENARIO_TYPES = ["Market_Collapse","Regulatory_Shock","Tech_Disruption","Cost_Explosion","Competitor_Blitz","Decoupling_Attack"]`, `PRICING_MODELS = ["Subscription","Pay-per-use","Transaction-fee","Freemium"]`; `canvasItemSchema` = `{ id: string (uuid, optional on input), text: string, tags: string[] optional, link_to_block_id: string optional }`; `updateBlockInput`, `patternSearchInput`, `simulationRunInput` (`{ cac>0, arpu>0, monthly_churn_rate: 0..1, fixed_opex_monthly>=0, starting_cash>0, months default 36 }`), `sensitivityInput` (`{ variable_ranges: Record<"cac"|"churn",[number,number]>, trials default 1000 }`), etc. — one zod schema per tool input, exported with inferred TS types.
  - `session.ts`: `createSession(): string` (returns `bmsess_<uuidv4>`); `getSession(handle): SessionState | null` where `SessionState = { handle, createdAt: number, canvas: Canvas | null }`; `touchSession(handle): void`; `isExpired(s, now=Date.now()): boolean` (24h TTL). Pure functions, injectable clock via optional param.

- [ ] **Step 1: Failing tests.** `session.test.ts`: handle matches `/^bmsess_[0-9a-f-]{36}$/`; get returns null for unknown; expired after 24h+1s (inject clock); `schema.test.ts`: `simulationRunInput.parse` rejects `arpu: -1`, accepts defaults (months=36); enums have exact values/lengths (9 blocks, 5 epicenters, 6 scenarios).
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run, verify PASS.**
- [ ] **Step 5: Commit** `git commit -am "feat: schemas + session engine"`

### Task 3: Canvas manager + `bm_canvas_create` / `bm_canvas_update_block`

**Files:**
- Create: `src/engine/canvas_manager.ts`
- Modify: `src/handlers/tools.ts` (create — registers these 2 tools), `src/server.ts`
- Test: `tests/canvas.test.ts`

**Interfaces:**
- Consumes: `session.ts`, `bm_schemas.ts`, `errors.ts`.
- Produces: `createCanvas(session, { title, industry, initial_value_proposition? }): Canvas` (Canvas = `{ canvas_id: uuid, session_handle, metadata: { title, industry, version: 1, updated_at: ISO }, blocks: Record<BLOCK_KEY, CanvasItem[]> }`); `updateBlock(canvas, blockKey, action, items): CanvasItem[]` mutating + audit; `registerCanvasTools(server, deps)` where deps = `{ getSession, touchSession }`. Tool result shapes per Spec §四.

- [ ] **Step 1: Failing tests.** create → returns `{ session_handle, canvas_id, status: "CREATED", message }`, canvas has 9 empty blocks, `initial_value_proposition` seeds VP. updateBlock ADD appends with auto uuid + `text`; REPLACE_ALL swaps; REMOVE removes by id. Unknown handle → throws ToolError 4003. Audit: VP without `link_to_block_id` to a CS item → 4001; RS item without VP+CH support in canvas → 4001; KA/KR without cost factor link → 4001. REMOVE nonexistent id → ToolError 4001.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement.** Audit runs after every successful mutation; violation rolls back (canvas unchanged).
- [ ] **Step 4: Run, verify PASS.** `npx vitest run`
- [ ] **Step 5: Commit.**

### Task 4: Pattern DB + `bm_pattern_search`

**Files:**
- Create: `src/data/patterns.json`, `src/engine/pattern_db.ts`
- Modify: `src/handlers/tools.ts`
- Test: `tests/pattern_db.test.ts`

**Interfaces:**
- Consumes: `bm_schemas.ts` enums.
- Produces: `Pattern` type (9 fields per Global Constraints); `loadPatterns(): Pattern[]`; `searchPatterns({ query?, category?, decoupling_stage? }): Pattern[]` — filters by category/stage, substring-matches `query` against `model_id_name`+`core_logic`+`mcp_prompt_trigger`; throws `ToolError(4002, "Pattern_NotFound")` when result empty. Data file: 21 entries transcribed from `ideas/MCP AI 代理專用：完整商業模式大清單與規劃 Schema.md` §二 (categories mapped: #1-8 Revenue, #9-13 Platform, #14-17 Operation, #18-21 Strategy; `decoupling_stage` mapped from 脫鉤節點 prose to the 5-value enum).

- [ ] **Step 1: Failing tests.** `loadPatterns().length === 21`; every pattern has all 9 non-empty fields; category in enum; stage in enum. `searchPatterns({ category: "Revenue" })` returns 8; `{ decoupling_stage: "Use" }` non-empty; `{ query: "剃刀" }` matches ≥2; `{ query: "zzz-not-exist" }` throws 4002; `{}` returns all 21.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** `patterns.json` (transcribe all 21; keep Chinese text verbatim) + `pattern_db.ts`.
- [ ] **Step 4: Run, verify PASS.**
- [ ] **Step 5: Commit.**

### Task 5: Recombination trio — `bm_pattern_recombine`, `bm_decoupling_analysis`, `bm_epicenter_ideation`

**Files:**
- Create: `src/engine/recombination.ts`
- Modify: `src/handlers/tools.ts`
- Test: `tests/recombination.test.ts`

**Interfaces:**
- Consumes: `pattern_db.ts`, `bm_schemas.ts`.
- Produces:
  - `recombine(basePatterns: Pattern[], goal?): { combined_model: { name, core_logic, sources: string[], mcp_prompt_trigger }, hypotheses: string[] }` — throws 4002 if any `base_pattern_ids` unknown or count ∉ [2,3].
  - `decouplingAnalysis(steps: { stage, activity_name, cost_type }[]): { total_cost_by_stage, friction_points: [{ stage, activity_name, cost_type, suggestion }], biggest_gap: { stage } }` — suggestions from `mcp_prompt_trigger` of patterns whose stage matches.
  - `epicenterIdeation(epicenter, constraints?): { ideation_directions: [{ angle, pattern_refs: string[] }], canvas_hints: Record<BLOCK_KEY, string> }` — one direction per epicenter value mapped to pattern subsets (Resource→KR/KA patterns, Offer→VP/RS patterns, Customer→CS/CR patterns, Finance→RS/CS patterns, Multiple→cross).
  - `registerRecombinationTools(server, deps)`.

- [ ] **Step 1: Failing tests.** recombine with 2 valid ids returns combined_model naming both; 1 id or 4 ids → 4002; unknown id → 4002. decoupling: 3 steps across stages → total_cost sums by stage; biggest_gap = stage with highest cost. epicenter: all 5 values accepted, each returns ≥1 direction with valid `pattern_refs` (ids exist in DB).
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, verify PASS.**
- [ ] **Step 5: Commit.**

### Task 6: Stress test + financial simulator — `bm_scenario_stress_test`, `bm_financial_simulator`

**Files:**
- Create: `src/engine/stress.ts`, `src/engine/simulator.ts`
- Modify: `src/handlers/tools.ts`
- Test: `tests/stress.test.ts`, `tests/simulator.test.ts`

**Interfaces:**
- Consumes: `bm_schemas.ts`.
- Produces:
  - `stressTest(scenarioType, severity: 1..5): { scenario_name, shocks: [{ block_key, effect }], survival_advice: string[] }` — 6 scenarios each with block-keyed shock templates scaled by severity; `severity` default 3.
  - `financialSimulator({ pricing_model, estimated_cac?, estimated_arpu?, monthly_churn_rate?, fixed_costs_monthly? }): { ltv?, ltv_cac_ratio?, payback_months?, verdict: "HEALTHY"|"CAUTION"|"UNHEALTHY", notes: string[] }` — `LTV = ARPU × GM / churn` (assume GM=1.0 when no margin input, document in notes); `LTV/CAC ≥ 3.0` → HEALTHY, `< 1.0` → UNHEALTHY, between → CAUTION; payback `< 12` required for HEALTHY. `churn = 0` → LTV `Infinity`, verdict CAUTION with note "无限留存需验证". Missing arpu/cac → null fields, verdict "INSUFFICIENT_DATA".
  - `registerSimulatorTools(server, deps)`.

- [ ] **Step 1: Failing tests.** stress: all 6 scenario types return shocks referencing valid block keys; severity 5 shocks ≥ severity 1. simulator: `arpu=100, churn=0.05, cac=300` → LTV=2000, ratio≈6.67, HEALTHY; `cac=2500` → ratio 0.8 UNHEALTHY; `churn=0` → Infinity guard; missing arpu → INSUFFICIENT_DATA; payback=30 months → not HEALTHY.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, verify PASS.**
- [ ] **Step 5: Commit.**

### Task 7: Simulation trio — `bm_simulation_run`, `bm_sensitivity_analysis`, `bm_simulation_feedback_loop`

**Files:**
- Create: `src/engine/monte_carlo.ts`
- Modify: `src/handlers/tools.ts`
- Test: `tests/simulation.test.ts`

**Interfaces:**
- Consumes: `simulator.ts` (unit-economics checks).
- Produces:
  - `runSimulation(input): { monthly: [{ month, new_customers, lost_customers, active_customers, mrr, opex, cash_balance }], unit_economics: { ltv, ltv_cac_ratio, payback_months, benchmarks_met: { ltv_cac: boolean, payback: boolean } }, first_negative_month: number | null }` — customers grow linearly (acquisition = active/12 assumption documented), MRR = active × arpu, cash_balance rolls `starting_cash`; months default 36.
  - `sensitivityAnalysis(input, seed?): { trials, insolvency_risk_pct, percentiles: { p10, p50, p90: number[] }, tornado: [{ variable, impact_range }] }` — seeded PRNG (mulberry32) sampling cac/churn uniformly within ranges; insolvency = any month cash_balance < 0; default trials 1000; same seed → identical output.
  - `feedbackLoop(results): { diagnostics: [{ code: "A"|"B"|"C", trigger, recommendation, canvas_blocks: BLOCK_KEY[] }] }` — A: payback ≥ 12 → CH/PLG; B: churn > 0.08 → CR/lock-in; C: runway < 6 months (min cash_balance / monthly burn) → KA outsourcing or RS upfront fee.
  - `registerSimulationTools(server, deps)`.

- [ ] **Step 1: Failing tests.** runSimulation: 36 default months length; cash never negative when starting_cash huge; first_negative_month correct for tight cash; benchmarks flags match Task 6 rules. sensitivity: fixed seed twice → deep-equal; insolvency_risk_pct in 0..100; percentiles ordered p10 ≥ p50 ≥ p90 per month (pessimistic lowest — assert p10 < p50 < p90 where variance exists). feedbackLoop: `payback_months: 18` → includes A; `churn: 0.15` → includes B; runway 4 → includes C; healthy input → empty diagnostics.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** (mulberry32 PRNG inline in `monte_carlo.ts`).
- [ ] **Step 4: Run, verify PASS.**
- [ ] **Step 5: Commit.**

### Task 8: `bm_hypothesis_matrix` + `bm_storyboard_narrative`

**Files:**
- Create: `src/engine/hypothesis.ts`
- Modify: `src/handlers/tools.ts`
- Test: `tests/hypothesis.test.ts`

**Interfaces:**
- Consumes: `session.ts` (canvas state), `bm_schemas.ts`.
- Produces:
  - `hypothesisMatrix(canvas): { riskiest_assumptions: [{ block_key, assumption, desirability_viability: "Desirability"|"Viability"|"Feasibility", mvp_experiment: string }], experiments: [...] }` — derives from empty/thin blocks (empty VP → desirability experiment "Landing Page 預售測試點擊率"; missing RS support → viability "A/B 定價測試驗證 ARPU"); `>= 3` entries.
  - `storyboard(canvas, perspective: "Customer_Journey"|"Investor_Pitch"|"Internal_Alignment"): { narrative: string, beats: [{ block_key, talking_point }] }` — per-perspective template over populated blocks; unpopulated canvas → narrative notes gaps.
  - `registerHypothesisTools(server, deps)`.

- [ ] **Step 1: Failing tests.** matrix on empty canvas returns ≥3 assumptions each with valid experiment string; matrix with full canvas still returns entries (not crash). storyboard: all 3 perspectives produce beats referencing populated block keys; unknown perspective → zod error.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, verify PASS.**
- [ ] **Step 5: Commit.**

### Task 9: Prompts (3) + full tool registration + end-to-end smoke test

**Files:**
- Create: `src/handlers/prompts.ts`, `tests/e2e.test.ts`
- Modify: `src/server.ts`

**Interfaces:**
- Consumes: all `register*Tools` functions.
- Produces: `registerPrompts(server)` registering `bm_workshop_facilitator`, `bm_disruption_audit`, `bm_pivot_strategy` with the SOP text from Skills 1–4 (facilitator: 描繪現狀→震央發想→壓力測試→故事驗證; audit: Skill 3 SOP; pivot: Skill 2+3 SOP). `src/server.ts` wires all 13 tools + 3 prompts.

- [ ] **Step 1: Failing tests.** `e2e.test.ts`: in-process MCP client (SDK `Client` + `InMemoryTransport`) lists **13 tools** with exact names (`bm_canvas_create, bm_canvas_update_block, bm_pattern_search, bm_pattern_recombine, bm_decoupling_analysis, bm_epicenter_ideation, bm_scenario_stress_test, bm_financial_simulator, bm_simulation_run, bm_sensitivity_analysis, bm_simulation_feedback_loop, bm_hypothesis_matrix, bm_storyboard_narrative`) and **3 prompts**; calls `bm_canvas_create` then `bm_canvas_update_block` round-trip; calls tool with bad params → JSON-RPC error.
- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** prompts + wiring.
- [ ] **Step 4: Run, verify PASS.** Full suite `npx vitest run` green; `npm run build` clean.
- [ ] **Step 5: Commit.** `git commit -am "feat: prompts + full tool wiring + e2e"`

### Task 10: Store writeback + coverage report (wg-implement gate)

**Files:**
- Modify: `specs/` via wagui tools (transition confirmed nodes as each tool lands; note deviations)
- Create: `reports/v1.0-implementation-report.md`

**Interfaces:** Consumes all tasks.

- [ ] **Step 1:** For each spec node whose requirement is implemented, transition `under_review → confirmed` with note linking the test file.
- [ ] **Step 2:** Run `wagui coverage` + `verify_citations` on the store; paste results into `reports/v1.0-implementation-report.md` (tests summary, coverage, citation pass rate, deviations from spec).
- [ ] **Step 3:** Commit report.

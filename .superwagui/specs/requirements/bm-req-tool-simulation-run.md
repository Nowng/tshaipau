---
id: bm-req-tool-simulation-run
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.8
title: 工具 bm_simulation_run：36 個月滾動財務模擬
sources:
  - path: ideas/MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation
      Skill).md
    startLine: 7
    endLine: 15
    digest: sha256:cd2872470094ea1cee15253cf7b65e9d708e032ddedfe809102152490a4fdc93
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 233
    endLine: 249
    digest: sha256:a84f8023ffb7af526648952e122ce777a5a28fc14817fc01a1e9e65cda4d41b3
    certainty: static
edges:
  - type: derives_from
    to: bm-dd-simulation-tools
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from alignment phase (decision A)
  - at: 2026-12-25
    by: agent
    action: create
    note: "alignment decision A: add 3 simulation tools (Skill 4)"
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix skill4 digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix skill4 digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest (per-line trimEnd algorithm)
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest (per-line trimEnd algorithm)
  - at: 2026-12-25
    by: agent
    action: note
    note: "I-3 engine fix decision (2026-12-25, user relayed 上級 agent review): adopt
      (B) spend-deducting. Verified claims: (1) monte_carlo.ts:117-118 launch
      cohort cash NOT deducted — TRUE; (2) :126 monthly cash omits
      newCustomers*cac — TRUE; (3) claimed \"Dynamic Financial Simulator Spec
      defines cogs_percentage/initial_customers\" — NOT in this store's binding
      docs (v1.0.0 Spec bm_financial_simulator schema has only
      estimated_cac/arpu/churn/fixed_costs; Skill 4 params list ends at
      starting_cash \"等\"). Resolution for v1.0: deduct monthly acquisition cost
      (newCustomers*cac); launch cohort funded at LAUNCH_CASH_RATIO=0.3 of
      starting_cash (senior agent's workable variant; full-cash variant would
      zero out cash and always go insolvent); COGS deferred — not in binding
      schema, logged as spec refinement candidate. Task 9b engine-fix
      implements."
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_simulation_run 36-month rolling simulation in
      src/engine/monte_carlo.ts; verified by tests/simulation.test.ts
      (runSimulation, 39 tests). Decision (B) I-3 implemented in Task 9b
      (f8abc4c): LAUNCH_CASH_RATIO=0.3 spend deduction + initial_customers.
      2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 2/6 simulation/finance/report researcher）：結論=無漂移；36 個月預設（src/engine/monte_carlo.ts:26 DEFAULT_MONTHS=36、:143；tests/simulation.test.ts:66-68 釘住）；I-3 決策(1)(2)落實：LAUNCH_CASH_RATIO=0.3(:31)、launch customers floor(starting_cash×0.3/cac)(:159)、launch acquisition 自現金扣除(:153-166)、月度 newCustomers=floor(active/12)×cac 扣除(:174-175)；initial_customers override 支援(:159)；COGS deferred 與 recorded decision 一致（engine/schema 無 cogs 欄位）；工具描述 tools.ts:558 與主張一致；『39 tests』為歷史計數快照"
---


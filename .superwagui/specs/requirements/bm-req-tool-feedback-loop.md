---
id: bm-req-tool-feedback-loop
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.8
title: 工具 bm_simulation_feedback_loop：圖板動態反饋閉環
sources:
  - path: ideas/MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation
      Skill).md
    startLine: 22
    endLine: 28
    digest: sha256:39591d84ec06991be38cca01ba8df388b8a798e69b2f7d9f3ad347a7ee5dff67
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 233
    endLine: 249
    digest: sha256:a84f8023ffb7af526648952e122ce777a5a28fc14817fc01a1e9e65cda4d41b3
    certainty: static
edges:
  - type: derives_from
    to: bm-dd-simulation-tools
  - type: related_to
    to: bm-req-tool-canvas-update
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
    action: transition
    note: 'Task 10 writeback: bm_simulation_feedback_loop diagnostics A/B/C in
      src/engine/monte_carlo.ts feedbackLoop(); verified by
      tests/simulation.test.ts describe("feedbackLoop") + MCP round-trip.
      2026-12-25.'
---


---
id: bm-req-tool-sensitivity
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.8
title: 工具 bm_sensitivity_analysis：蒙地卡羅與龍捲風敏感度分析
sources:
  - path: ideas/MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation
      Skill).md
    startLine: 17
    endLine: 20
    digest: sha256:ad0222b7dbf90286727c05b791eda220a5380cf048a7b1615fe91f77eaeb1cb0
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
    action: transition
    note: "Task 10 writeback: bm_sensitivity_analysis (Monte Carlo + tornado) in
      src/engine/monte_carlo.ts sensitivityAnalysis(); verified by
      tests/simulation.test.ts. Note M-9b-2: tool description does not yet
      mention launch-cohort deduction (non-blocking carry-over). 2026-12-25."
---


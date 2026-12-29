---
id: bm-skill-4-financial-simulation
type: requirement
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.85
title: Agent Skill 4：動態財務模擬與風險驗證（階段四，Quant Coach）
sources:
  - path: ideas/MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation
      Skill).md
    startLine: 1
    endLine: 43
    digest: sha256:b705fd4a0bfd88768dbed0f484ed0f957aee40f6c0e1085409f051def253b470
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-financial
  - type: related_to
    to: bm-req-tool-hypothesis
  - type: derives_from
    to: bm-con-financial-benchmarks
  - type: related_to
    to: bm-dd-simulation-tools
  - type: related_to
    to: bm-req-tool-simulation-run
  - type: related_to
    to: bm-req-tool-sensitivity
  - type: related_to
    to: bm-req-tool-feedback-loop
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: Skill 4 (Quant Coach) SOP delivered via
      bm_workshop_facilitator prompt (故事驗證 stage); tools
      bm_financial_simulator/bm_simulation_run/bm_sensitivity_analysis; verified
      by tests/e2e.test.ts + tests/simulator.test.ts + tests/simulation.test.ts.
      2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 4/6 skills researcher）：結論=無漂移；10/10 步驟（skills/bm-financial-validation/SKILL.md）；7 tests；v1.2 composite_stress_test 為加法擴展"
---


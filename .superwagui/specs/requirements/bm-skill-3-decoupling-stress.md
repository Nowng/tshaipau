---
id: bm-skill-3-decoupling-stress
type: requirement
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: Agent Skill 3：脫鉤破口與極限壓力測試（階段三，紅隊）
sources:
  - path: ideas/MCP 專用 Agent Skill 3：脫鉤破口與極限壓力測試 (Decoupling & Stress-Test Skill).md
    startLine: 1
    endLine: 40
    digest: sha256:ee6cfafce78124c98f97c1eb37b152582a6ca04a2dab0bce5f3b018a19f242ae
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: edit
    note: apply confirmed alignment decision
  - at: 2026-12-25
    by: agent
    action: edit
    note: apply confirmed alignment decision
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: Skill 3 (紅隊) SOP delivered via bm_disruption_audit +
      bm_pivot_strategy prompts; tools
      bm_decoupling_analysis/bm_scenario_stress_test; verified by
      tests/e2e.test.ts + tests/recombination.test.ts + tests/stress.test.ts.
      2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 4/6 skills researcher）：結論=無漂移；6/6 步驟（skills/bm-decoupling-stress/SKILL.md）；7 tests 通過（note『11/11』為過時計數）"
---


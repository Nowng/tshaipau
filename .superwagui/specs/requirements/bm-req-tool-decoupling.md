---
id: bm-req-tool-decoupling
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_decoupling_analysis：Teixeira CVC 脫鉤分析
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 175
    endLine: 198
    digest: sha256:ad24575cf18fe8344d643de4ad9b74cc60ded57a9294d14131b0643548659d79
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_decoupling_analysis (CVC 5-stage cost aggregation +
      friction) in src/engine/recombination.ts decouplingAnalysis(); verified by
      tests/recombination.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；decouplingAnalysis()（src/engine/recombination.ts:400）；CVC_STAGES 五階 Evaluate/Choose/Pay/Use/Dispose（bm_schemas.ts:27）；total_cost_by_stage/friction_points/biggest_gap（平手取 CVC 順序）全部成立；空 steps→4002 Decoupling_Steps_Empty；輸入契約無金額欄位、每 step=1 成本單位（docblock :396）與 v1.0 一致"
---


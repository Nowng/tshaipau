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
---


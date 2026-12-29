---
id: bm-req-tool-pattern-search
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_pattern_search：商業模式知識庫檢索
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 142
    endLine: 174
    digest: sha256:51dd1d165c7fa1b4f46684177738639584a0cda92d5cc82afb835819188b942f
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 286
    endLine: 296
    digest: sha256:d247874290d09aec2223640c52ecbb043e4081287f4f59eda9dd3f5ae50fc3e7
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
    note: "Task 10 writeback: bm_pattern_search in src/engine/pattern_db.ts over
      src/data/patterns.json; verified by tests/pattern_db.test.ts
      (loadPatterns/searchPatterns + MCP round trips). 2026-12-25."
---


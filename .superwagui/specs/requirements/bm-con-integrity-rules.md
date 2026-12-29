---
id: bm-con-integrity-rules
type: constraint
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 圖板連貫性三律（Canvas Integrity Audit）
sources:
  - path: ideas/MCP 專用商業模式理論與核心框架庫 (Theoretical Frameworks & Models).md
    startLine: 5
    endLine: 29
    digest: sha256:b35c023a6b2ed1308b4982367b728b9f7faca216574e2974ca59f8078d36c673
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
    note: 'Task 10 writeback: three integrity laws (VP↔CS, KA/KR bidirectional id
      match) implemented in src/engine/canvas_manager.ts audit; verified by
      tests/canvas.test.ts "canvas integrity audit". 2026-12-25.'
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=無漂移；8/8 完整性規則成立（src/engine/canvas_manager.ts:70-341,451）；43 tests 通過（review note『39+』為歷史計數）"
---


---
id: bm-con-pattern-kb-schema
type: constraint
ears: ubiquitous
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 模式知識庫 9 欄位 Schema 與 21 模式清單
sources:
  - path: ideas/MCP AI 代理專用：完整商業模式大清單與規劃 Schema.md
    startLine: 8
    endLine: 221
    digest: sha256:8f394ae14acbb4427b57ab5e83f7edb9fcca3e0d7f529c0a56f0d202888b898f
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
    note: "Task 10 writeback: 9-field pattern schema + 21 patterns in
      src/data/patterns.json + src/engine/pattern_db.ts; verified by
      tests/pattern_db.test.ts (loadPatterns/searchPatterns). 2026-12-25."
---


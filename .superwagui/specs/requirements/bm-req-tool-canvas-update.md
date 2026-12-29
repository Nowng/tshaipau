---
id: bm-req-tool-canvas-update
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_canvas_update_block：9 格卡片 ADD/REPLACE_ALL/REMOVE
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 88
    endLine: 141
    digest: sha256:171b4b154584e1d4b8b428f81a7c5bb1db6f168b92e263ef4134c2f7bc1c6692
    certainty: static
edges:
  - type: derives_from
    to: bm-req-session
  - type: derives_from
    to: bm-req-canvas-schema
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_canvas_update_block ADD/REPLACE_ALL/REMOVE in
      src/engine/canvas_manager.ts; verified by tests/canvas.test.ts
      (updateBlock mechanics + integrity audit). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=無漂移；4 操作語意成立（src/handlers/tools.ts:193-306）；v1.1 batch_update、v1.2 snapshot/rollback 為加法擴展；14 tests"
---


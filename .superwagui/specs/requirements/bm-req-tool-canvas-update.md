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
---


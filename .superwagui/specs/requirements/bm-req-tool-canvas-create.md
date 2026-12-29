---
id: bm-req-tool-canvas-create
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_canvas_create：建立圖板會話
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 88
    endLine: 141
    digest: sha256:171b4b154584e1d4b8b428f81a7c5bb1db6f168b92e263ef4134c2f7bc1c6692
    certainty: static
edges:
  - type: derives_from
    to: bm-req-session
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_canvas_create in src/engine/canvas_manager.ts +
      src/handlers/tools.ts; verified by tests/canvas.test.ts (createCanvas +
      MCP round trips) + tests/e2e.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=無漂移；v1.0 建立語意未變；v1.1 auto-layout 為加法且非破壞（src/handlers/tools.ts:116-191）；7 tests"
---


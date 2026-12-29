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
    note: semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=無漂移；v1.0
      建立語意未變；v1.1 auto-layout 為加法且非破壞（src/handlers/tools.ts:116-191）；7 tests
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.8 binding 修訂（design §4.5、§5-5）：seeded-create notes 陷阱文件化；additive
      最小化——無 seed 時 response 形状严格不变；Rule 1 strict 本體不动。
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.8 T2 落地（commit d01e642）：O1 實作——initial_value_proposition 存在時 response 加 additive
      notes（seeded VP 無 link_to_block_id、strict Rule 1 下後續 update 回 4001 Canvas_Logic_Conflict 之
      Trap 文件化，須 REMOVE 或 REPLACE_ALL 處理）；無 seed 時 Strict response 形状不變；tool description
      同步。
---

When bm_canvas_create is called with initial_value_proposition seeded, the system shall include an additive notes: string[] in the response (present only when seeded; response shape strictly unchanged when not seeded), documenting that a seeded VALUE_PROPOSITION block has no link_to_block_id and under strict Rule 1 any subsequent bm_canvas_update_block returns 4001 Canvas_Logic_Conflict until the seed is removed via REMOVE or replaced with a linked VP via REPLACE_ALL; the tool description shall document this trap. Rule 1 strict body unchanged (v1.8 O1: documentation-only, no behavior change).
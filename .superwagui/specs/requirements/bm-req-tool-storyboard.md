---
id: bm-req-tool-storyboard
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_storyboard_narrative：故事化與簡報生成
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 262
    endLine: 273
    digest: sha256:39e95a5c9ef33512289679798376a32861cdc494dd43494f36cc7a74a54febfe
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
    note: 'Task 10 writeback: bm_storyboard_narrative (per-perspective narrative
      template) in src/engine/hypothesis.ts storyboard(); verified by
      tests/hypothesis.test.ts describe("storyboard"). 2026-12-25.'
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 2/6 simulation/finance/report researcher）：結論=無漂移；bm_storyboard_narrative（tools.ts:663-682）：三視角、beats+敘事文本、未填區塊標為 gaps（empty beats）、unknown perspective→-32602、unknown session/no canvas→4003、成功時 touches session；perspective enum 與 v1.0.0 source [262-273] 完全一致（bm_schemas.ts:68-72 Customer_Journey/Investor_Pitch/Internal_Alignment）；engine storyboard()（src/engine/hypothesis.ts:264）；tests/hypothesis.test.ts:158-168 it.each 三視角（beats 恰參照已填 block keys）、:176 empty canvas"
---


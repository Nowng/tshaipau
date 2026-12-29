---
id: bm-req-tool-hypothesis
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_hypothesis_matrix：最脆弱假設與 MVP 實驗藍圖
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 250
    endLine: 261
    digest: sha256:456c383259f8a0c9b7dac32a5bebbaf6b5605569d31de5941a8543f5058933bb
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
    note: "Task 10 writeback: bm_hypothesis_matrix (riskiest assumptions from
      empty/thin canvas) in src/engine/hypothesis.ts hypothesisMatrix();
      verified by tests/hypothesis.test.ts + MCP round trips. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；hypothesisMatrix()（src/engine/hypothesis.ts:101）；THIN_THRESHOLD=2(:57)、BASELINE_POOL 保底≥3(:76)；empty/thin 規則與規格描述一致；tests/hypothesis.test.ts 釘住 empty canvas≥3、full canvas 不崩潰、MCP round-trip、未知 session→4003；工具註冊 src/handlers/tools.ts:648"
---


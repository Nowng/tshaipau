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
---


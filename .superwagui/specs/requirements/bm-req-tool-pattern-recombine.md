---
id: bm-req-tool-pattern-recombine
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_pattern_recombine：Gassmann 90% 重組引擎
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 142
    endLine: 174
    digest: sha256:51dd1d165c7fa1b4f46684177738639584a0cda92d5cc82afb835819188b942f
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
    note: "Task 10 writeback: bm_pattern_recombine (90% rule) in
      src/engine/recombination.ts; verified by tests/recombination.test.ts
      (recombine/resolveBasePatterns + trio tools round trips). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；recombineWithEdges() 逐字引用 Gassmann 90% 法則（src/engine/recombination.ts:215,251-254 三條路徑＝對抗/協同/強制融合）；input schema 與 v1.0 一致（bm_schemas.ts:163）；legacy recombine()/resolveBasePatterns() 保留且 pure-biglist 輸出 byte-identical（:298,:313）；混合庫 id 解析/edge-driven/proposed_canvas_diffs 為增量擴充（tests/recombine_ext.test.ts 29 its）；v1.0 示例 id 屬舊示意（現行 PAT_NN 編號制下會 4002），無須裁決"
---


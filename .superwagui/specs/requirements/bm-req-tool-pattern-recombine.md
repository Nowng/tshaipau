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
---


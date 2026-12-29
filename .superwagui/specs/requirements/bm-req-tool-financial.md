---
id: bm-req-tool-financial
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_financial_simulator：單位經濟學與 ARR/MRR 試算
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 233
    endLine: 249
    digest: sha256:a84f8023ffb7af526648952e122ce777a5a28fc14817fc01a1e9e65cda4d41b3
    certainty: static
edges:
  - type: related_to
    to: bm-dd-simulation-tools
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_financial_simulator (unit economics + ARR/MRR) in
      src/engine/simulator.ts; verified by tests/simulator.test.ts + positivity
      guards in tests/simulation.test.ts. 2026-12-25."
---


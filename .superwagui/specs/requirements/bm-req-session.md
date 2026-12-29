---
id: bm-req-session
type: requirement
ears: state
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: Stateful Session：bmsess_ handle 與 24h TTL
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 20
    endLine: 26
    digest: sha256:7f55d28c2934fc2c978dc8c7a876db0a401fbcef7022db6a34bad37a33969cdf
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 286
    endLine: 296
    digest: sha256:d247874290d09aec2223640c52ecbb043e4081287f4f59eda9dd3f5ae50fc3e7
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
    note: "Task 10 writeback: implemented by src/engine/session.ts (bmsess_<uuid>
      handle, 24h TTL, in-memory); verified by tests/session.test.ts (12 tests)
      + tests/e2e.test.ts round-trip. 2026-12-25 v1.0 run."
---


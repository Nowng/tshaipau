---
id: bm-con-financial-benchmarks
type: constraint
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 財務健康度基準與公式
sources:
  - path: ideas/MCP 專用商業模式財務機制、指標與創投審查規範 (Financial Models, Metrics & VC
      Evaluation).md
    startLine: 20
    endLine: 44
    digest: sha256:b8e93f435cfaa36c9494243729565d6f8fe6f7a55c1912cd91fe3ac915320360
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
    note: "Task 10 writeback: benchmark thresholds/formulas implemented in
      src/engine/simulator.ts + src/engine/monte_carlo.ts; verified by
      tests/simulator.test.ts + tests/simulation.test.ts. 2026-12-25."
---


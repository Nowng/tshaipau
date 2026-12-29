---
id: req.stress.06
type: requirement
ears: ubiquitous
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: The system shall always enforce runSimulation consistently across all
  invocations.
sources:
  - path: src/engine/monte_carlo.ts
    startLine: 142
    endLine: 214
    digest: sha256:b8a3aebc30bdf5bf7199c12553c8ad40680b3859e93cf60d1bb0ca89e9e833b0
    certainty: static
edges: []
review:
  - at: 2026-12-27
    by: stress
    action: create
  - at: 2026-12-27
    by: stress
    action: transition
---

The system shall always enforce runSimulation consistently across all invocations.
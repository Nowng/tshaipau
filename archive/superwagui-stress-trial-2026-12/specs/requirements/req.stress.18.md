---
id: req.stress.18
type: requirement
ears: state
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: While arrow_function@94 is active, the system shall preserve its invariants.
sources:
  - path: tests/e2e.test.ts
    startLine: 94
    endLine: 258
    digest: sha256:339ea0649913cbdf263f754b495fc75977562ccd34fb5b18527c035e8d353267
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

While arrow_function@94 is active, the system shall preserve its invariants.
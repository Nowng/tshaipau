---
id: req.stress.17
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: When connectE2eClient is invoked, the system shall perform its defined
  behavior exactly once.
sources:
  - path: tests/e2e.test.ts
    startLine: 72
    endLine: 92
    digest: sha256:b9a6d8cabcd53b14a49fc90eba41398cea868a410a7b0f3351bae48b38b1ee93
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

When connectE2eClient is invoked, the system shall perform its defined behavior exactly once.
---
id: req.stress.08
type: requirement
ears: state
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: While arrow_function@139 is active, the system shall preserve its invariants.
sources:
  - path: src/engine/recombination.ts
    startLine: 139
    endLine: 163
    digest: sha256:5efe41cce2967cd64153697bc4f6e05b1a1b7bc6fb420673df8d0cef246b001e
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

While arrow_function@139 is active, the system shall preserve its invariants.
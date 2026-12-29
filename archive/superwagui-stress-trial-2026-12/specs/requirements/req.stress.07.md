---
id: req.stress.07
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: When resolveBasePatternRefs is invoked, the system shall perform its
  defined behavior exactly once.
sources:
  - path: src/engine/recombination.ts
    startLine: 134
    endLine: 164
    digest: sha256:63ba98b1b3b09c4ea7e519cdec6a0fe007ac09b52db02b9474e4d01fc5130ce8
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

When resolveBasePatternRefs is invoked, the system shall perform its defined behavior exactly once.
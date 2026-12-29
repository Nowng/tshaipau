---
id: req.stress.03
type: requirement
ears: state
status: under_review
nature: technical
origin: inferred
confidence: 0.7
title: While arrow_function@134 is active, the system shall preserve its invariants.
sources:
  - path: src/engine/composite_stress.ts
    startLine: 134
    endLine: 134
    digest: sha256:7f451fe2ba2eb034921fe5df9a185c81df3367ffadd3bc3bba5b8f7c591bc8eb
    certainty: static
edges: []
review:
  - at: 2026-12-27
    by: stress
    action: create
  - at: 2026-12-27
    by: stress
    action: transition
  - at: 2026-12-27
    by: stress
    action: transition
    note: "stress: reversing earlier decision"
---

While arrow_function@134 is active, the system shall preserve its invariants.
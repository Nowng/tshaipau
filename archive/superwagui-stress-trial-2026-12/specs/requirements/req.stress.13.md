---
id: req.stress.13
type: requirement
ears: state
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: While arrow_function@118 is active, the system shall preserve its invariants.
sources:
  - path: src/schema/bm_schemas.ts
    startLine: 118
    endLine: 142
    digest: sha256:bc8cb8bf1793357666cbca3621faca165b83b305cb1ea51e8641c3e2d21bc2b7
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

While arrow_function@118 is active, the system shall preserve its invariants.
---
id: req.stress.14
type: requirement
ears: unwanted
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: If arrow_function@276 fails, the system shall report the error and remain
  stable.
sources:
  - path: src/schema/bm_schemas.ts
    startLine: 276
    endLine: 276
    digest: sha256:b0bcbf37dcafb196e8ce5d3768c780b7249d896af01d54696a20632c08dc4f95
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

If arrow_function@276 fails, the system shall report the error and remain stable.
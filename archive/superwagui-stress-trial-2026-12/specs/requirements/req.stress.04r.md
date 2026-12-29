---
id: req.stress.04r
type: requirement
ears: event
status: under_review
nature: business
origin: explicit
confidence: 0.9
title: The system shall perform revised behavior when the target is invoked
sources:
  - path: src/engine/composite_stress.ts
    startLine: 135
    endLine: 135
    digest: sha256:17e660d1e736db39d3631b1824cfead855a7d8f50404d708da713598c694bf67
    certainty: static
edges: []
review:
  - at: 2026-12-27
    by: stress
    action: create
---

When the target is invoked, the system shall perform the revised behavior exactly once.

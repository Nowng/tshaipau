---
id: req.stress.16
type: requirement
ears: ubiquitous
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: The system shall always enforce expectToolError consistently across all
  invocations.
sources:
  - path: tests/canvas.test.ts
    startLine: 27
    endLine: 37
    digest: sha256:3d87954e860177e05200aad2c5ca0c41d94aca7c9b811ec5d0f8a20974559b53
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

The system shall always enforce expectToolError consistently across all invocations.
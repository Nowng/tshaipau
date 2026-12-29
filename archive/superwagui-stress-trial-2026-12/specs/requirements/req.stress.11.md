---
id: req.stress.11
type: requirement
ears: ubiquitous
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: The system shall always enforce patIdNumber consistently across all
  invocations.
sources:
  - path: src/handlers/prompts.ts
    startLine: 25
    endLine: 27
    digest: sha256:aa1cd0869d4a1960fdf80fe4cbbe9a805491c4b83d126f8c42a5d6a24e90f496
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

The system shall always enforce patIdNumber consistently across all invocations.
---
id: req.stress.01
type: requirement
ears: ubiquitous
status: under_review
nature: technical
origin: inferred
confidence: 0.7
title: The system shall always enforce arrow_function@112 consistently across
  all invocations.
sources:
  - path: scripts/parse-gassmann55.mjs
    startLine: 112
    endLine: 112
    digest: sha256:6af63d5c3fd566fe6c6d1ac9d50c370b008dd166cf8d5b6b5c166414c2155949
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

The system shall always enforce arrow_function@112 consistently across all invocations.
---
id: req.stress.19
type: requirement
ears: unwanted
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: If makeCanvas fails, the system shall report the error and remain stable.
sources:
  - path: tests/hypothesis.test.ts
    startLine: 24
    endLine: 38
    digest: sha256:14c0179edbbea04b106a04939c7f2951de29e6ae716dad498a40e47c5fdfed59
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

If makeCanvas fails, the system shall report the error and remain stable.
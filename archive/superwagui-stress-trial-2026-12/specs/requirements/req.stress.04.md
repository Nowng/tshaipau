---
id: req.stress.04
type: requirement
ears: unwanted
status: superseded
nature: technical
origin: inferred
confidence: 0.7
title: If arrow_function@135 fails, the system shall report the error and remain
  stable.
sources:
  - path: src/engine/composite_stress.ts
    startLine: 135
    endLine: 135
    digest: sha256:17e660d1e736db39d3631b1824cfead855a7d8f50404d708da713598c694bf67
    certainty: static
edges:
  - type: supersedes
    to: req.stress.04r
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
    note: "stress: replaced by revised requirement"
---

If arrow_function@135 fails, the system shall report the error and remain stable.
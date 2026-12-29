---
id: req.stress.09
type: requirement
ears: unwanted
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: If createSession fails, the system shall report the error and remain stable.
sources:
  - path: src/engine/session.ts
    startLine: 60
    endLine: 64
    digest: sha256:67c726fdd460e9dee512fd2b26e498f4d1abf0882f6f59a09b3d4d1ae4a9a3e2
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

If createSession fails, the system shall report the error and remain stable.
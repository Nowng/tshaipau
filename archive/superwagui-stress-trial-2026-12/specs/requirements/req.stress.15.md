---
id: req.stress.15
type: requirement
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: Where newCanvas is enabled, the system shall apply its optional behavior.
sources:
  - path: tests/canvas.test.ts
    startLine: 15
    endLine: 25
    digest: sha256:6f62ed37b3c8e7dfb0bdb6ef67db16e65ba09bcff5975ada0977eb2e6ea9bc3f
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

Where newCanvas is enabled, the system shall apply its optional behavior.
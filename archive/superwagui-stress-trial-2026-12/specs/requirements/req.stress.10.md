---
id: req.stress.10
type: requirement
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: Where getSession is enabled, the system shall apply its optional behavior.
sources:
  - path: src/engine/session.ts
    startLine: 66
    endLine: 68
    digest: sha256:717ea1f273ac06782e81d1a02bf2b468df0b7cf0f809bec81c280c832eddd505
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

Where getSession is enabled, the system shall apply its optional behavior.
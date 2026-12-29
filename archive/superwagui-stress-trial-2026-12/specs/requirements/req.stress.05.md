---
id: req.stress.05
type: requirement
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: Where unitEconomics is enabled, the system shall apply its optional behavior.
sources:
  - path: src/engine/monte_carlo.ts
    startLine: 110
    endLine: 140
    digest: sha256:007f48e88a440081c15bbf7f873b5d7be959abaf2075843b4af657b1723b284c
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

Where unitEconomics is enabled, the system shall apply its optional behavior.
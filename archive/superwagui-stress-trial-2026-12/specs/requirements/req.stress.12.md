---
id: req.stress.12
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: When renderPatternBrowse is invoked, the system shall perform its defined
  behavior exactly once.
sources:
  - path: src/handlers/prompts.ts
    startLine: 36
    endLine: 53
    digest: sha256:7ad7f25476dddcf3b254e3e65899726d571ba411b9fb5f7178a4150135d6a273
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

When renderPatternBrowse is invoked, the system shall perform its defined behavior exactly once.
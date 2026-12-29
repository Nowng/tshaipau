---
id: req.stress.02
type: requirement
ears: event
status: under_review
nature: technical
origin: inferred
confidence: 0.7
title: When stripCitations is invoked, the system shall perform its defined
  behavior exactly once.
sources:
  - path: scripts/parse-gassmann55.mjs
    startLine: 115
    endLine: 120
    digest: sha256:c93a19895b4cd9dfc302591ba592d9b9b2a03a259477be9712459433b628fc42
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

When stripCitations is invoked, the system shall perform its defined behavior exactly once.
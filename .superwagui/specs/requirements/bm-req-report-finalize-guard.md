---
id: bm-req-report-finalize-guard
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: When bm_report_finalize is called again on an already finalized report,
  the system shall return t...
sources:
  - path: reports/live-test-v1.6-2026-12-29.md
    startLine: 76
    endLine: 80
    digest: sha256:f340a7da970c37bc67f3a6531132f07945c67ad2c74c57bc3cb45eec65490323
    certainty: static
  - path: README.md
    startLine: 322
    endLine: 323
    digest: sha256:713003e7e446a7f5e3372c7cf73e0d15b35ca9d1dc19b06530e637e353ab5ee2
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-v1.6.1-finalize-guard-design.md
    startLine: 37
    endLine: 56
    digest: sha256:224f4f64ab9971e2f3fe1153da0b0e82b6c90bef799778a10c7eb6afb554792f
    certainty: static
  - path: src/handlers/tools.ts
    startLine: 744
    endLine: 814
    digest: sha256:8ebbe1159dc5b038f61615da271dbaea2a402dca19c08128ed791ff8f4ae3cf4
    certainty: static
  - path: src/engine/report_html.ts
    startLine: 177
    endLine: 183
    digest: sha256:ae7e9515245db43f53a377f2f7fdfb2eec1602f9e423276b584ee8175e87ce6e
    certainty: static
edges: []
review:
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: agent
    action: transition
---

When bm_report_finalize is called again on an already finalized report, the system shall return the original finalized_at timestamp together with an already_finalized: true flag, and shall not re-stamp finalized_at.
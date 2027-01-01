---
id: bm-req-rollback-cache-invalidation
type: requirement
ears: event
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: bm_canvas_rollback 還原後失效財務模擬快取
sources:
  - path: docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md
    startLine: 89
    endLine: 108
    digest: sha256:c1b24aed46502
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-canvas-update
review:
  - at: 2027-01-01
    by: agent
    action: create
    note: "v2.1 SPEC_BINDING: bound from
      docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md §2.2
      (R2, boss Option A)"
---

When bm_canvas_rollback successfully restores a canvas snapshot, the server shall clear the session's cached simulation parameters and result (last_simulation_params / last_simulation_result) so a subsequent bm_pitch_deck_generate falls back to the percent-only degradation template instead of carrying stale financial data; bm_canvas_update_block shall deliberately NOT invalidate the cache (incremental edits keep it useful).
---
id: req.migration.no-gate-override
type: requirement
ears: unwanted
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 證據門檻不得以 override 繞過
sources: []
edges:
  - type: related_to
    to: req.migration.pipeline-done
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: bound from approved design
      docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
---

If 遷移過程中任一 gate（含 citations_ok、no_blocking_drift）失敗，代理程式應不記錄任何 spwg override；必須修正失敗直至 gate 真綠（G3）。
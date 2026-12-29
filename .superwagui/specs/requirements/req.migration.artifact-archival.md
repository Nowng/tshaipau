---
id: req.migration.artifact-archival
type: requirement
ears: state
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: stress/demo 產物歸檔（不刪除）
sources: []
edges: []
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: bound from approved design
      docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
---

When 歸檔階段（Phase 0）完成時，所有 stress/demo 產物應位於 archive/：巢狀 trial store（.superwagui/specs/specs/，21 份 req.stress.*＋_meta/）、stress-candidates.json、replacement-04.md、demo plan.json 歸入 archive/superwagui-stress-trial-2026-12/；.superpowers/sdd/ 整份歸入 archive/superpowers-sdd-2026-12/；舊 specs/ 目錄殼消失（git mv 歷史保留）；不刪除任何舊產物。
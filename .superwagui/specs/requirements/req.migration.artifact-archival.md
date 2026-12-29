---
id: req.migration.artifact-archival
type: requirement
ears: state
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: stress/demo 產物歸檔（不刪除）
sources:
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 74
    endLine: 79
    digest: sha256:eb171ace35e9047c8f5558660e027b2bb26daef4dde82e827271134283127dc7
    certainty: static
edges: []
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: bound from approved design
      docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
  - at: 2026-12-29
    by: agent
    action: edit
    note: citation repair（T4）：bind 時 sources 為空；補引用遷移設計文檔相關章節／AC
  - at: 2026-12-29
    by: agent
    action: transition
    note: review confirm（T7）：本規格主張已由對應證據達成：T1 commit 90dbdf6；archive/ 產物在位、舊 specs/
      殼消失（AC4）；依 sensei 核准設計（DESIGN_REVIEW）與核准計畫 T7 確認
---

When 歸檔階段（Phase 0）完成時，所有 stress/demo 產物應位於 archive/：巢狀 trial store（.superwagui/specs/specs/，21 份 req.stress.*＋_meta/）、stress-candidates.json、replacement-04.md、demo plan.json 歸入 archive/superwagui-stress-trial-2026-12/；.superpowers/sdd/ 整份歸入 archive/superpowers-sdd-2026-12/；舊 specs/ 目錄殼消失（git mv 歷史保留）；不刪除任何舊產物。
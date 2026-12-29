---
id: req.migration.no-gate-override
type: requirement
ears: unwanted
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 證據門檻不得以 override 繞過
sources:
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 28
    endLine: 28
    digest: sha256:28317f7b7749d5d9f83263c85cbfbef65dd889397f242bea86c6b4ffe0f768f5
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 122
    endLine: 122
    digest: sha256:b7ed9d0ec19f9b82debc71cdf48279a60aedbce31bb85979e4fa5aa40fdf141b
    certainty: static
edges:
  - type: related_to
    to: req.migration.pipeline-done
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
    note: review confirm（T7）：本規格主張已由對應證據達成：全程零 spwg override 記錄（AC3）；依 sensei
      核准設計（DESIGN_REVIEW）與核准計畫 T7 確認
---

If 遷移過程中任一 gate（含 citations_ok、no_blocking_drift）失敗，代理程式應不記錄任何 spwg override；必須修正失敗直至 gate 真綠（G3）。
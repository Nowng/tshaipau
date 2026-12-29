---
id: req.migration.store-relocation
type: requirement
ears: state
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: Store 遷移：40 份舊規格入駐 .superwagui/specs/
sources:
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 81
    endLine: 88
    digest: sha256:ccdb3001e9b035c5a83df3427b28ba531856f3385cc4b97cfb88e4898625f47e
    certainty: static
edges:
  - type: related_to
    to: req.migration.semantic-comparison
  - type: related_to
    to: req.migration.artifact-archival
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
    note: review confirm（T7）：本規格主張已由對應證據達成：T2 commit 066c5f7；40 份規格入
      .superwagui/specs/、plan coverage 47 specs（AC1）；依 sensei
      核准設計（DESIGN_REVIEW）與核准計畫 T7 確認
---

When store 遷移階段（Phase 1）完成時，規格 store 應含 40 份遷移入駐的舊規格（28 requirement＋4 constraint＋5 design-decision＋3 impl-note；含退役規格，Q2=(iii)）；spwg doctor 應回報 0 malformed；每份規格的 ID、status、review 歷史、edges、sources 與原件一致（唯一允許的差異：citation 更新與附隨 review entry）。
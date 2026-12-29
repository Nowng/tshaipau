---
id: req.migration.semantic-comparison
type: requirement
ears: state
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 40 份逐項語意比對（Q1=(c)）
sources:
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 90
    endLine: 103
    digest: sha256:2123dfccaa4ef92ca350b9730b7e7b431a539ceec8d21199f8f0c6ce5fabf77a
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 126
    endLine: 126
    digest: sha256:dc2ed1fd7217f6c1edfb79bfccf5854837951c816536bf2a73512c801a245b4f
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
    note: "citation repair（T4）：bind 時 sources 為空；補引用遷移設計文檔相關章節／AC"
---

When 語意比對階段（Phase 2）完成時，40 份入駐規格每份都已對 v1.2 現行代碼／測試逐項比對，且每份留有比對 review entry（標註比對日期、執行者與結論：無漂移／措辭更新／漂移已按 sensei 拍板處理）；語意漂移項按 domain 分批回報 sensei 拍板（更新措辭／supersede／reject 依 Q2=(iii)：status 不動、rejection 記入 review entry）。
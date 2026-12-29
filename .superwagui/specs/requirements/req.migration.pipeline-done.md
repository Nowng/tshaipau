---
id: req.migration.pipeline-done
type: requirement
ears: state
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: pipeline 推進至 DONE
sources:
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 113
    endLine: 116
    digest: sha256:501c66622b24ec45a2750b00c4182a62fc2982c53a98d8c805d90f3f1fe16767
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 125
    endLine: 125
    digest: sha256:9aaf4a999be84d8a2a99406f3d157ec1bc65951062a35d8cd81fe2e48dae3901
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
    note: review confirm（T7）：本規格主張已由對應證據達成：T7 執行中：VERIFYING→REVIEWING→FINISHING→DONE
      依序推進（AC6）；依 sensei 核准設計（DESIGN_REVIEW）與核准計畫 T7 確認
---

When 遷移工作完成時，superwagui pipeline state 應為 DONE：走過 SPEC_BINDING→PLANNING→READY_TO_IMPLEMENT→IMPLEMENTING→VERIFYING→REVIEWING→FINISHING，每道 gate（specs_bound、plan_has_spec_ids、tests_pass、review_done、citations_ok、no_blocking_drift）真實通過，全程零 override（G6）。
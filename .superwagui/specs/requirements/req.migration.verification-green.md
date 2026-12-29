---
id: req.migration.verification-green
type: requirement
ears: state
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 遷移驗證全綠（spwg verify exit 0）
sources:
  - path: docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
    startLine: 121
    endLine: 121
    digest: sha256:d3a81fff6bc31d6ace7d81283e5b48bb5b396ffe090f9113de9e4df8c80eabb2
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
    note: review confirm（T7）：本規格主張已由對應證據達成：T4/T6 verify exit 0：tests
      434/434、citations 47/47、drift 0 findings/66 clean（AC2）；依 sensei
      核准設計（DESIGN_REVIEW）與核准計畫 T7 確認
---

When 遷移驗證完成時，spwg verify --test-cmd "npm test" 應 exit 0：tests（baseline 27 檔／434 tests 全綠）、citations（56 條 sources，含 Phase 3 搬遷後 12 條 docs 路徑的機械 re-cite）、drift 全數通過。
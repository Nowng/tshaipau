---
id: req.migration.verification-green
type: requirement
ears: state
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 遷移驗證全綠（spwg verify exit 0）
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

When 遷移驗證完成時，spwg verify --test-cmd "npm test" 應 exit 0：tests（baseline 27 檔／434 tests 全綠）、citations（56 條 sources，含 Phase 3 搬遷後 12 條 docs 路徑的機械 re-cite）、drift 全數通過。
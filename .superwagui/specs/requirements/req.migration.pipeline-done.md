---
id: req.migration.pipeline-done
type: requirement
ears: state
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: pipeline 推進至 DONE
sources: []
edges: []
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: bound from approved design
      docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
---

When 遷移工作完成時，superwagui pipeline state 應為 DONE：走過 SPEC_BINDING→PLANNING→READY_TO_IMPLEMENT→IMPLEMENTING→VERIFYING→REVIEWING→FINISHING，每道 gate（specs_bound、plan_has_spec_ids、tests_pass、review_done、citations_ok、no_blocking_drift）真實通過，全程零 override（G6）。
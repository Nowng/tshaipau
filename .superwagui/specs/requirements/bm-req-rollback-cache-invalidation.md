---
id: bm-req-rollback-cache-invalidation
type: requirement
ears: event
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: bm_canvas_rollback 還原後失效財務模擬快取
sources:
  - path: docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md
    startLine: 89
    endLine: 108
    digest: sha256:c1b24aed4650217674a1ea2954114795222c2ab5917f75c8f637083b76baeb62
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-canvas-update
review:
  - at: 2027-01-01
    by: agent
    action: create
    note: "v2.1 SPEC_BINDING: bound from
      docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md §2.2
      (R2, boss Option A)"
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T2 落地（commit b2cdb5a）：bm_canvas_rollback 還原成功後清除
      session.last_simulation_params / last_simulation_result（update_block
      刻意不失效——快取保留最新參數）；tests/snapshot.test.ts＋3 測試
      （rollback 後 pitch deck 走百分比降級模板、無快取不 throw、重跑模擬後
      快取一致，TDD RED→GREEN）；snapshot.test.ts 22/22。"
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T5 verify re-cite：SPEC_BINDING 時 digest 誤錄為截斷
      13-hex（c1b24aed46502），補正為完整值
      c1b24aed4650217674a1ea2954114795222c2ab5917f75c8f637083b76baeb62；
      design 文件內容未變、行 range 89–108 不變。"
---

When bm_canvas_rollback successfully restores a canvas snapshot, the server shall clear the session's cached simulation parameters and result (last_simulation_params / last_simulation_result) so a subsequent bm_pitch_deck_generate falls back to the percent-only degradation template instead of carrying stale financial data; bm_canvas_update_block shall deliberately NOT invalidate the cache (incremental edits keep it useful).
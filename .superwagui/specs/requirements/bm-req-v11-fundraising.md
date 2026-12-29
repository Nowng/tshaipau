---
id: bm-req-v11-fundraising
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: bm_simulation_run 融資預警 recommended_fundraising_month（3 個月 OPEX 儲備）
sources:
  - path: docs/superwagui/specs/2026-12-25-v1.1-polish-design.md
    startLine: 1
    endLine: 135
    digest: sha256:d3f26b6ca3ba4114e8445fcfc1b3991023b6e34285c9f2f8c2385ca217f81c78
    certainty: static
  - path: docs/superwagui/plans/2026-12-25-v1.1-polish.md
    startLine: 1
    endLine: 172
    digest: sha256:0fa688be52d7e4ea1863a7db177c2e3f2e1b6361e47652ad5fc22a301e142a3f
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-simulation-run
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 2 scope node (fundraising milestone)"
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 2 writeback: FUNDRAISING_RESERVE_MONTHS=3,
      recommended_fundraising_month + insolvent_at_launch in
      src/engine/monte_carlo.ts, commit 42f790d; review Approved 0C/0I/3M; M1
      edge gap carried to Task 6 docs note (扫描自第 1 个月末起算)."
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 2 writeback confirmed: recommended_fundraising_month +
      insolvent_at_launch; commit 42f790d; review Approved 0C/0I/3M."
  - at: 2026-12-29
    by: agent
    action: edit
    note: "v1.2 遷移 re-cite：docs/superpowers→docs/superwagui 路徑搬遷（T3）；digest 不變（內容相同）"
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 2/6 simulation/finance/report researcher）：結論=無漂移；3 個月 OPEX 儲備預設 intact（fundraising_threshold_mode 預設 fixed_opex=v1.1 行為 monte_carlo.ts:169；fundraising_warning_months 預設 3；total_outflow mode 將 acquisition cost 加入 base :187-188；launch deduction 永不 entering base）；digest re-cite 主張驗證 OK；v1.2 參數化為增量——規格較 live feature 窄但主张在預設下仍成立（非漂移）；建議 follow-up spec 捕捉 fundraising_threshold_mode/fundraising_warning_months 語義使 store 反映 v1.2"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "superwagui 整理 re-cite：plans/2026-12-25-v1.1-polish.md 標頭（line 3）與 Spec 路徑（line 11）superpowers→superwagui 用詞更新；行數不變（1–172），digest 同步更新"
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7-nrr 證據結案（③實作）：commit 42f790d（reserve=3×monthly opex：monte_carlo.ts+22、tools.ts、tests/fundraising.test.ts 129+）；現行實作於 src/engine/monte_carlo.ts runSimulation 水位迴圈（v1.7 T1 後行號 shift，以函數級為準）；向後相容守衛釘住預設行為"
---


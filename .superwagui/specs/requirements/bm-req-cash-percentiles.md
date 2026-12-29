---
id: bm-req-cash-percentiles
type: requirement
ears: event
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_cash_percentiles：蒙地卡羅逐月現金百分位分析（显式參數、确定性 seed、共用 helper）
sources:
  - path: docs/superwagui/specs/2026-12-29-v1.8-design.md
    startLine: 141
    endLine: 152
    digest: sha256:82b75804d3f28110780348bd18d8471cd053f3355f99beba56691e596aafa556
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-sensitivity
  - type: derives_from
    to: bm-dd-simulation-tools
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: v1.8 binding：MC 百分位工具（design §4.8、§5-7）；與 sensitivity 共用 helper、显式參數無
      session_handle
---

When bm_cash_percentiles is called, the system shall run a Monte Carlo cash simulation through a new pure engine export cashPercentiles(input) in src/engine/monte_carlo.ts (sharing an extracted helper with sensitivityAnalysis — percentile computation + trial-loop pattern; sensitivityAnalysis refactored to the same helper with unchanged behavior pinned by existing tests): parameters with a variable_ranges entry are uniformly sampled per trial (mulberry32), parameters without ranges stay fixed at baseline; each trial runs runSimulation (deterministic with explicit seed; omitted seed falls back to time seed, consistent with sensitivity production behavior); insolvency mirrors sensitivity (any month cash_balance < 0); output { status, trials, insolvency_risk_pct, percentiles: { p10, p50, p90 } } where each array has length months and each element is the cross-trial percentile of that month's cash (linear interpolation per monte_carlo.ts:312-319); input schema cashPercentilesInput: cac positive, arpu positive, monthly_churn_rate 0..1, fixed_opex_monthly min 0, starting_cash positive, months int 1..1200 default 36, optional monthly_expansion_rate/monthly_contraction_rate 0..1, optional variable_ranges { cac/arpu/churn/opex each { low, high } with low<high (churn bounded 0..1, others positive) }, trials int default 1000 max 100000, optional seed int; no session_handle (v1.8 explicit params only, design §5-7).
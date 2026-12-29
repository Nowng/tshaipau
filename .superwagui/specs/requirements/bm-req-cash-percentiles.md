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
    digest: sha256:f30d38cab567a2c004b0bce8a05f041f1dba0a3c0317f0f39558d628e965598a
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
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.8 T5 落地（commit 6cc00dd）：src/engine/monte_carlo.ts 新 export cashPercentiles(input, seed?)＋共用 helper runTrialSweep／cashPercentileColumns（module-private、mulberry32 不匯出——plan 舊條目與 design §4.8 衝突時以 design 為準）；給 variable_ranges 的參數逐 trial 均匀取樣、未給者固定 baseline；逐 trial runSimulation（seed 確定性、缺省時間种子）→ 逐月現金跨 trial 百分位（線性插值）；倒閉定義 mirror sensitivity（任月 cash_balance<0）；輸出 {status, trials, insolvency_risk_pct, percentiles: {p10,p50,p90}}（三陣列長度＝months）；cashPercentilesInput 無 session_handle；註冊於 bm_sensitivity_analysis 後；測試 tests/cash_percentiles.test.ts 11 它（seed 確定性×2、default trials、逐月 p10≤p50≤p90、risk∈[0,100]、寬 churn range 倒閉風險＞窄 range、無 range 收斂單軌、MCP round-trip、defaults、-32602 拒收、churn 邊界接受）。"
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.8 T7 re-cite（reviewer minor #3）：內嵌引用 monte_carlo.ts:312-319→314-321（T5 重構 shift、內容不變）；design §4.8 引用範圍 141–152 digest 重算 sha256:f30d38ca…（舊 82b75804…）；design 同段「p50… p90」笔誤修復為 p90。"
---

When bm_cash_percentiles is called, the system shall run a Monte Carlo cash simulation through a new pure engine export cashPercentiles(input) in src/engine/monte_carlo.ts (sharing an extracted helper with sensitivityAnalysis — percentile computation + trial-loop pattern; sensitivityAnalysis refactored to the same helper with unchanged behavior pinned by existing tests): parameters with a variable_ranges entry are uniformly sampled per trial (mulberry32), parameters without ranges stay fixed at baseline; each trial runs runSimulation (deterministic with explicit seed; omitted seed falls back to time seed, consistent with sensitivity production behavior); insolvency mirrors sensitivity (any month cash_balance < 0); output { status, trials, insolvency_risk_pct, percentiles: { p10, p50, p90 } } where each array has length months and each element is the cross-trial percentile of that month's cash (linear interpolation per monte_carlo.ts:314-321 — post-T5-refactor lines, content unchanged); input schema cashPercentilesInput: cac positive, arpu positive, monthly_churn_rate 0..1, fixed_opex_monthly min 0, starting_cash positive, months int 1..1200 default 36, optional monthly_expansion_rate/monthly_contraction_rate 0..1, optional variable_ranges { cac/arpu/churn/opex each { low, high } with low<high (churn bounded 0..1, others positive) }, trials int default 1000 max 100000, optional seed int; no session_handle (v1.8 explicit params only, design §5-7).
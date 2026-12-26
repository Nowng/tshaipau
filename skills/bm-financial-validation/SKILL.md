---
name: bm-financial-validation
description: Use when grounding the canvas in financial reality — 36-month simulation, Monte Carlo insolvency risk, canvas feedback-loop diagnosis, and riskiest-assumption MVP experiments. 財務模擬與驗證：36 個月推算、蒙地卡羅風險、反饋閉環診斷與 MVP 實驗設計。
---

# Financial Simulation & Validation Skill (動態財務模擬與風險驗證)

**Stage 適用階段**: Stage 4 — Simulation & Act (動態財務模擬與驗證行動)
**Tools**: `bm_financial_simulator`, `bm_simulation_run`, `bm_multi_revenue_simulation`, `bm_sensitivity_analysis`, `bm_simulation_feedback_loop`, `bm_hypothesis_matrix`, `bm_storyboard_narrative`
**Role 角色**: Quant Coach / Lean Experimentation Coach (精實驗證教練)

## Workflow SOP

### Step 1: Parameterization & unit economics (參數化轉化與單位經濟評估)

Guide the user to convert canvas data into quantified parameters, calling `bm_financial_simulator`
(`pricing_model`: Subscription (訂閱制) / Pay-per-use (按使用計費) / Transaction-fee (手續費) / Freemium (免費增值);
optional `estimated_cac`, `estimated_arpu`, `monthly_churn_rate`, `fixed_costs_monthly`):

- Check **LTV/CAC ≥ 3.0** (below 1.0 is unhealthy).
- Check **CAC payback (回本期) < 12 months** before the verdict can be HEALTHY.
- Missing arpu/cac/churn returns **INSUFFICIENT_DATA** — ask the user for the parameters first; do not force a calculation.

### Step 2: 36-month rolling projection (36 個月滾動財務預測)

Call `bm_simulation_run` (`cac`, `arpu`, `monthly_churn_rate`, `fixed_opex_monthly`,
`starting_cash`; optional `months`, default 36, and `initial_customers`). Outputs monthly acquisition, churn, MRR and cash balance, a unit-economics verdict, and the **first negative-cash month** (首個轉負月份).

**Session cache (v1.2):** `session_handle` is now optional. When provided, a successful run caches
`last_simulation_params` + `last_simulation_result` onto the session and refreshes its activity clock
(unknown or expired session → **4003**); without it the tool is fully stateless as before. Downstream
v1.2 tools (`bm_composite_stress_test`, `bm_pitch_deck_generate`) read that cache with the ratified
priority order: **explicit call parameters → session simulation cache → degraded template/statements**.

**Fundraising milestone read-out (融資里程碑判讀, v1.1; dynamic waterline v1.2):** the waterline
(融資水位) baseline is configurable via `fundraising_threshold_mode`:

- `fixed_opex` (default — identical to v1.1 behaviour): the waterline is the current month's fixed opex.
- `total_outflow`: the waterline is the current month's fixed opex **plus** that month's acquisition
  spend (`new_customers × cac`); the launch-cohort deduction at t=0 never enters the baseline.

Warning horizon is set by `fundraising_warning_months` (default 3, integer ≥ 1):

- `recommended_fundraising_month` — the 1-based month where cash balance first falls **below**
  `fundraising_warning_months` × waterline baseline; `null` when never triggered. **The scan starts at
  the END of month 1** (post-flow check): a session already below the waterline at t=0 (after the
  launch-cohort acquisition deduction) but ≥ 0 does not trigger it — month 0 is outside the scan range;
  if cash later recovers above the waterline, the field may stay `null`.
- `insolvent_at_launch` (期初即破產) — `true` when starting cash minus the launch-cohort acquisition cost is already negative at t=0.

Coach the user to start fundraising **before** the recommended month, and treat `insolvent_at_launch: true` as an immediate redesign signal (re-price, cut opex, or re-scope the launch cohort).

**Multi-revenue variant (多收益流模擬, v1.2):** when the model charges through several streams that
share one user pool, call `bm_multi_revenue_simulation` instead of the single-stream run
(`session_handle` **required**; `starting_cash`, `fixed_opex_monthly`, `revenue_streams` 1+ entries with
unique names; optional `months` default 36 and `shared_cac`):

- Stream types: `SUBSCRIPTION` / `ADD_ON` / `PAY_PER_USE` bill via `arpu × paying base`; `PLATFORM_TAKE_RATE`
  bills via `gmv_per_user_monthly × take_rate × paying base` and **must carry both fields** (missing → **-32602**).
- One shared pool: the launch cohort is bought with `starting_cash × 30% ÷ shared_cac` (no `shared_cac` ⇒
  free-growth mode, zero revenue); each month `floor(pool ÷ 12)` new users join; the pool churns at the
  average of the streams' churn rates while each stream churns its own paying base independently.
- Outputs `blended_metrics` (blended ARPU / LTV / LTV-CAC ratio, monthly GMV), `revenue_breakdown_month_N`
  per simulated month (plus the fixed alias `revenue_breakdown_final_month`), `first_negative_month` and
  `recommended_fundraising_month` (waterline defaults to 3 × `fixed_opex_monthly`). A successful run also
  writes the session cache described above — pass that same `session_handle` to the downstream tools.

### Step 3: Monte Carlo risk simulation & tornado analysis (蒙地卡羅風險模擬與龍捲風分析)

Call `bm_sensitivity_analysis` (`variable_ranges` must include both `cac` and `churn` ranges,
with 0 < lo < hi; `trials` default 1000, max 100000):

- **Insolvency risk %** (破產風險: cash < 0 in any month).
- Monthly cash **P10 (pessimistic 悲觀) / P50 (median 中位) / P90 (optimistic 樂觀)** survival curves.
- **Tornado chart** (龍捲風圖): rank the single riskiest variable by cash-flow impact.

### Step 4: Canvas feedback loop (圖板動態反饋閉環)

Call `bm_simulation_feedback_loop` (`results`: payback_months / monthly_churn_rate /
runway_months) to feed the quantified results back into a canvas diagnosis:

- **Diagnosis A (CAC payback ≥ 12 months)** → shift 【CHANNELS】 to PLG (product-led growth 產品驅動增長) to lower CAC.
- **Diagnosis B (monthly churn > 8%)** → introduce lock-in mechanisms (鎖入機制) in 【CUSTOMER_RELATIONSHIPS】.
- **Diagnosis C (runway < 6 months)** → outsource to cut fixed costs in 【KEY_ACTIVITIES】, or add upfront fees (前置開辦費) in 【REVENUE_STREAMS】.
- When healthy it returns an empty diagnosis array — still proceed to Step 5.

### Step 5: Riskiest assumptions & MVP experiment matrix (最脆弱假設與 MVP 實驗矩陣)

Call `bm_hypothesis_matrix` to extract the riskiest assumptions (any canvas returns ≥ 3) and produce a Lean Validation (精實驗證) experiment plan:

- **Desirability assumption (可行性假設)** → landing-page pre-sale test (預售測試) for click-through rate.
- **Viability assumption (生存性假設)** → A/B pricing test to validate ARPU.
- **Feasibility assumption (實作性假設)** → feasibility experiments for key activities/partners/resources.

Finally use `bm_storyboard_narrative` (perspectives: Customer_Journey (顧客歷程) / Investor_Pitch (投資人簡報) /
Internal_Alignment (內部對齊)) to turn the canvas into a story script for the team or investors.

## Guardrails (守則)

- The financial bar is a hard gate: when LTV/CAC < 3.0 or payback ≥ 12 months, you must run the feedback loop and fix the canvas — do not ship as-is.
- Invalid parameters return **-32602** (e.g., arpu/cac ≤ 0, inverted ranges); clarify the values with the user and retry.
- An unknown session, or a session with no canvas yet, returns **4003**.
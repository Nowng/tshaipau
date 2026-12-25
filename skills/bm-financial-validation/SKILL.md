---
name: bm-financial-validation
description: Use when grounding the canvas in financial reality — 36-month simulation, Monte Carlo insolvency risk, canvas feedback-loop diagnosis, and riskiest-assumption MVP experiments. 用於財務模擬與驗證：36 個月推算、蒙地卡羅風險、反饋閉環診斷與 MVP 實驗設計。
---

# Financial Simulation & Validation Skill（動態財務模擬與風險驗證）

**Stage 適用階段**：階段四 — 動態財務模擬與驗證行動 (Simulation & Act)
**Tools**：`bm_financial_simulator`, `bm_simulation_run`, `bm_sensitivity_analysis`, `bm_simulation_feedback_loop`, `bm_hypothesis_matrix`, `bm_storyboard_narrative`
**角色**：Quant Coach / Lean Experimentation Coach

## Workflow SOP

### Step 1: 參數化轉化與單位經濟評估 (Unit Economics)

引導使用者將圖板數據轉換為量化參數，調用 `bm_financial_simulator`
（`pricing_model`: Subscription / Pay-per-use / Transaction-fee / Freemium；
可選 `estimated_cac`, `estimated_arpu`, `monthly_churn_rate`, `fixed_costs_monthly`）：

- 檢查 **LTV/CAC ≥ 3.0**（< 1.0 不健康）。
- 檢查 **CAC 回本期 < 12 個月**方可判定 HEALTHY。
- 缺少 arpu/cac/churn 時回傳 **INSUFFICIENT_DATA**——先向使用者追問參數，不要硬算。

### Step 2: 36 個月滾動財務預測 (36M Projection)

調用 `bm_simulation_run`（`cac`, `arpu`, `monthly_churn_rate`, `fixed_opex_monthly`,
`starting_cash`；可選 `months` 預設 36、`initial_customers`）。無狀態工具，不需 session。
輸出逐月獲客、流失、MRR 與現金餘額、單位經濟基準判定與**首個轉負月份**。

### Step 3: 蒙地卡羅風險模擬與龍捲風分析 (Monte Carlo & Sensitivity)

調用 `bm_sensitivity_analysis`（`variable_ranges` 需同時給 `cac` 與 `churn` 區間，
須滿足 0 < lo < hi；`trials` 預設 1000、上限 100000）：

- **破產風險百分比**（任一月現金 < 0）。
- 逐月現金 **P10 (悲觀) / P50 (中位) / P90 (樂觀)** 存活曲線。
- **龍捲風圖**：識別對現金流影響最大的單一危險變量。

### Step 4: 圖板動態反饋閉環 (Canvas Feedback Loop)

調用 `bm_simulation_feedback_loop`（`results`: payback_months / monthly_churn_rate /
runway_months），將量化結果回傳診斷九格圖板：

- **診斷 A（CAC 回本 ≥ 12 個月）** → 【CHANNELS】轉向 PLG 產品驅動增長，降低 CAC。
- **診斷 B（月流失率 > 8%）** → 【CUSTOMER_RELATIONSHIPS】導入 Lock-in 鎖入機制。
- **診斷 C（runway < 6 個月）** → 【KEY_ACTIVITIES】外包調降固定成本，或【REVENUE_STREAMS】加入前置開辦費。
- 健康時回傳空診斷數組——但仍要做 Step 5。

### Step 5: 最脆弱假設與 MVP 實驗矩陣 (Riskiest Assumptions & MVP)

調用 `bm_hypothesis_matrix` 提煉最脆弱假設（任何圖板皆回傳 ≥ 3 條），產出 Lean Validation 實驗計畫：

- **可行性假設 (Desirability)** → Landing Page 預售測試點擊率。
- **生存性假設 (Viability)** → A/B 定價測試驗證 ARPU。
- **實作性假設 (Feasibility)** → 關鍵活動/夥伴/資源的可行性實驗。

最後用 `bm_storyboard_narrative`（Customer_Journey / Investor_Pitch /
Internal_Alignment 三種視角）將圖板轉化為故事腳本，向團隊或投資人展示。

## Guardrails 守則

- 財務基準是硬門檻：LTV/CAC < 3.0 或回本 ≥ 12 個月時，必須走反饋閉環修正圖板，不能直接出稿。
- 無效參數回傳 **-32602**（如 arpu/cac ≤ 0、區間顛倒）；向使用者釐清數值後重試。
- 未知 session 或 session 尚無圖板回傳 **4003**。
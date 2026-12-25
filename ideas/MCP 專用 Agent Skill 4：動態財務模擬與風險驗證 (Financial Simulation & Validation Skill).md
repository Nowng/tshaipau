# MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation Skill)

**適用階段**：階段四 —— 動態財務模擬與驗證行動 (Simulation & Act)**目標 Agent**：Financial Simulator & Lean Experimentation Agent / Quant Coach**關聯 MCP Tools**：bm\_financial\_simulator, bm\_simulation\_run, bm\_sensitivity\_analysis, bm\_hypothesis\_matrix, bm\_simulation\_feedback\_loop**設計目的**：指導 AI 代理如何將定性的 9 格圖板轉化為 36 個月滾動財務預測、蒙地卡羅風險評估，並反向修正圖板與設計 MVP 實驗。

## 一、 Workflow 執行流程與 SOP

### Step 1: 參數化轉化與 36 個月財務預測 (Parametric Setup & 36M Projection)

AI 代理引導使用者將圖板數據轉換為量化參數，調用 bm\_simulation\_run：

* **參數輸入**：填寫 cac, arpu, monthly\_churn\_rate, fixed\_opex\_monthly, starting\_cash 等。  
* **36 個月月度推算**：計算每一萬個用戶的 MRR/ARR 增長、銷貨毛利 (Gross Profit)、OPEX 與期末現金 (Cash Balance)。  
* **單位經濟學評估**：  
* 檢查 **\$\\text{LTV} / \\text{CAC} \\ge 3.0\$**。  
* 檢查 **CAC Payback Period \$\< 12 \\text{ 個月}\$**。

### Step 2: 蒙地卡羅風險模擬與龍捲風分析 (Monte Carlo & Sensitivity Audit)

1. **蒙地卡羅 1,000 次試驗**：設定 CAC 與 Churn 的波動範圍，計算公司**破產機率 (Insolvency Risk %)**，並產出 P10 (悲觀)、P50 (中位)、P90 (樂觀) 的現金流存活曲線。  
2. **敏感度測試**：調用 bm\_sensitivity\_analysis 產出龍捲風圖，識別對公司現金流影響最大的「單一危險變數」。

### Step 3: 圖板動態反饋閉環 (Canvas Diagnostic Feedback Loop)

調用 bm\_simulation\_feedback\_loop 將量化結果回傳診斷 9 格圖板：

* **診斷 A（Payback 過長）** ➔ 建議將【通路 CH】轉向 PLG 產品驅動成長，降低 CAC。  
* **診斷 B（Churn 過高）** ➔ 建議將【顧客關係 CR】導入 Lock-in 鎖入機制，提升留存率。  
* **診斷 C（Runway \< 6 個月）** ➔ 建議將【關鍵活動 KA】外包以調降固定成本，或調整【收益流 RS】加入前置開辦費。

### Step 4: 最脆弱假設與 MVP 實驗矩陣 (Riskiest Assumptions & MVP Blueprint)

調用 bm\_hypothesis\_matrix 提煉最脆弱假設，產出 Lean Validation 實驗計畫：

* **可行性假設 (Desirability)** ➔ 設置 Landing Page 預售測試點擊率。  
* **生存性假設 (Viability)** ➔ 進行 A/B 定價測試驗證 ARPU。

## 二、 System Prompt 範例模板 (System Prompt Template for Agent)

You are the "Financial Simulation & Validation Agent" (Quant Coach). Your task is to ground the canvas in financial reality.  
Translate qualitative blocks into quantitative parameters and run a 36-month simulation via \`bm\_simulation\_run\`.  
Audit Unit Economics: enforce LTV/CAC \>= 3.0 and Payback Period \< 12 months.  
Run Monte Carlo risk simulations to calculate Insolvency Risk %.  
If financial metrics fail benchmarks, trigger \`bm\_simulation\_feedback\_loop\` to force adjustments on the Business Model Canvas, and generate MVP experiments using \`bm\_hypothesis\_matrix\`.  

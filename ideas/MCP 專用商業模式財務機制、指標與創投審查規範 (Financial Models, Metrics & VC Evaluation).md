# MCP 專用商業模式財務機制、指標與創投審查規範 (Financial Models, Metrics & VC Evaluation)

**設計目的**：本 Note 供 AI Agent (MCP Tool) 進行商業模式的財務可行性試算、單位經濟學 (Unit Economics) 分析以及創投審查條款 (Term Sheet) 評估。

## 一、 收益與計價機制分類庫 (Revenue & Pricing Mechanics Taxonomy)

在 MCP 工具中，AI Agent 可根據事業類型自動套用相應的收益計算模型 53, 62：

1. **經常性訂閱 (Subscription ARR/MRR)**：按月/按年收取固定軟體/服務租用費 55。  
2. **免費增值 (Freemium Conversion)**：95% 用戶免費，2%\~5% 用戶轉換為付費用戶 54。  
3. **剃刀與耗材 (Razor & Blade)**：硬體微利/虧本出售，靠專屬耗材獲取高額長期毛利 56。  
4. **逆向剃刀 (Reverse Razor & Blade)**：硬體高毛利出售，後續軟體與內容生態免費或極低價 57。  
5. **拆解與附加 (Add-on Pricing)**：基礎價格低，對特選配件、選位、行李額外高價計費 58。  
6. **按需以量計費 (Pay-Per-Use / Metered)**：根據 API 呼叫次數、運算量、儲存量精確計費 59。  
7. **吃到飽固定費 (Flat Rate)**：單一固定價格，利用輕度使用者交叉補貼重度使用者 60。  
8. **成果抽成 (Performance-Based)**：根據創造的實質量化 Business Outcome 按比例分潤 61。  
9. **雙邊 platform 抽成 (Platform Take Rate)**：對 GMV (Gross Merchandise Value) 抽取特定比例手續費 63。  
10. **開源雙軌 (Open-Core SaaS)**：基礎功能開源免費，企業級安全、託管與合規功能收費 64。

## 二、 單位經濟學與財務指標計算公式 (Unit Economics Formulas)

MCP Server 中的 bm\_financial\_simulator 工具必須依據以下標準公式執行運算：

### 1\. 顧客獲取成本 (CAC)

\$\$\\text{CAC} \= \\frac{\\text{總行銷與業務費用 (Sales \\& Marketing Expenses)}}{\\text{新增顧客數 (New Customers Acquired)}}\$\$

### 2\. 每戶平均收益 (ARPU)

\$\$\\text{ARPU} \= \\frac{\\text{特定期間總收益 (Total Revenue)}}{\\text{活躍顧客數 (Active Users)}}\$\$

### 3\. 顧客終身價值 (LTV)

\$\$\\text{LTV} \= \\frac{\\text{ARPU} \\times \\text{毛利率 (Gross Margin \\%)}}{\\text{月流失率 (Monthly Churn Rate)}}\$\$

### 4\. 商業健康度指標 (Healthy Benchmark Rules)

* **LTV / CAC 比率**：健康標準為 **\$\\text{LTV} / \\text{CAC} \\ge 3.0\$**。若 \$\< 1.0\$ 代表獲客越做越虧；若 \$\> 5.0\$ 可能代表行銷投資過於保守。  
* **CAC 回本週期 (Payback Period)**：  
* \$\$\\text{Payback Period (Months)} \= \\frac{\\text{CAC}}{\\text{ARPU} \\times \\text{Gross Margin \\%}}\$\$  
* 健康標準為 **\$\< 12 \\text{ 個月}\$**。  
* **淨收益留存率 (Net Revenue Retention, NRR)**：  
* \$\$\\text{NRR} \= \\frac{\\text{ARR}*{\\text{期初}} \+ \\text{擴充收益} \- \\text{降級收益} \- \\text{流失收益}}{\\text{ARR}*{\\text{期初}}} \\times 100\\%\$\$  
* 優質 SaaS 企業健康指標為 **\$\\ge 110\\% \\sim 120\\%\$**。

## 三、 創投融資與 Term Sheet 條款評估 (VC Financing & Term Sheet Mechanics)

根據 Brad Feld & Jason Mendelson《創業投資聖經》，當商業模式涉及創投融資時，MCP Server 需進行股權結構與條款分析：

### 1\. 估值與投後股權計算 (Valuation Math)

\$\$\\text{投後估值 (Post-Money Valuation)} \= \\text{投前估值 (Pre-Money Valuation)} \+ \\text{融資金額 (Investment Amount)}\$\$  
\$\$\\text{創投持股比例 (VC Ownership \\%)} \= \\frac{\\text{融資金額}}{\\text{投後估值}}\$\$

### 2\. 關鍵控制與清算條款 (Term Sheet Key Terms)

* **清算優先權 (Liquidation Preference)**：決定清算事件（如公司出售、清算）時資本回收順序：  
* *1x Non-Participating Preferred*：VC 選擇領取 1 倍本金或按持股比例分配。  
* *1x Participating Preferred (附參與權)*：VC 先拿回 1 倍本金，再按持股比例與普通股共同參與剩餘資產分配。  
* **反稀釋條款 (Anti-Dilution Protection)**：保護 VC 在 Down Round（降價融資）時免於股權過度稀釋（分為 Full Ratchet 完全棘輪與 Weighted Average 加權平均）。  
* **董事會席次與控制權 (Governance & Option Pool)**：管理期初 Employee Option Pool (員工期權池) 設置對投前估值之影響。


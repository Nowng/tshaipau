# MCP 專用商業模式創新與動態演化引擎 (Innovation Mechanics, Recombination & Stress-Testing)

**設計目的**：本 Note 專供 AI Agent (MCP Tool) 作為動態創新引導引擎，包含發想震央、模式重組演算法、脫鉤實作 5 步驟、情境壓力測試與假設驗證機制。

## 一、 Osterwalder 商業模式發想 5 大震央 (Epicenters of Business Model Innovation)

根據《圖解獲利世代實戰操作手冊》，商業模式創新通常源於某個具體的「發想震央 (Epicenter)」，並帶動全圖板 9 格的鏈式改變 88, 90：

1. **資源驅動 (Resource-driven)**：自企業現有的獨特資源、核心能力或基礎設施出發（如：AWS 將內部閒置伺服器基礎設施擴展為全球雲端服務）90。  
2. **價值主張驅動 (Offer-driven)**：創造全新的價值主張或解決未被滿足的痛點，再倒推構建對應的運力與資源（如：Zipcar 提供分時租車）90。  
3. **顧客驅動 (Customer-driven)**：自特定客群未被滿足的新需求或行為轉變出發（如：23andMe 提供個人基因檢測）90。  
4. **財務驅動 (Finance-driven)**：自全新的收益流、訂價機制或成本結構轉型出發（如：Xerox 從高價賣影印機轉為按頁收費的使用量計價模式）90。  
5. **多震央驅動 (Multiple-epicenter driven)**：同時自多個區塊引發衝擊與連動（如：Cirque du Soleil 馬戲團重組價值主張、成本結構與目標客群）75。

## 二、 Gassmann 90% 創造性重組機制 (Pattern Recombination Engine)

根據 Oliver Gassmann《The Business Model Navigator》，**90% 的新商業模式皆為既有 55 種模式要素的創造性重組 (Creative Imitation & Recombination)** 49, 101。

### AI Agent 重組演算法規則

* **相似性原則 (Similarity Principle)**：將同產業或相近領域成功模式複製並調適至當前目標情境 101。  
* **對抗性原則 (Antagonistic Principle)**：故意挑選與現有產業主導邏輯（Dominant Industry Logic）完全相反的模式強制強迫結合（例如對傳統買斷制硬體強迫套用 Freemium 或 Performance-based）101。  
* **雙模式交叉（Dual-Pattern Fusion）**：將兩組看似相克或無關的模式融合（例：Subscription \+ Razor & Blade，或 Platform \+ Open Source）103。

## 三、 快速原型拆解 (Prototyping & Parallel Design)

在 AI 協同設計對話中，AI Agent 應貫徹「不急於下結論，同時構建多套原型」原則，自動生成 3 套差異化原型供團隊評估 91：

* **原型 A：保守優化型 (Incremental / Conservative)** — 維持既有架構，微調通路與定價機制以降低營運風險 91。  
* **原型 B：激進顛覆型 (Disruptive / Bold)** — 完全套用訂閱制、雙邊平台或脫鉤策略，重新定義價值鏈 91。  
* **原型 C：極限輕量型 (Extreme / Asset-light)** — 剔除所有固定資產與非核心活動，完全透過外包、開源或 P2P 運作 91。

## 四、 Teixeira 脫鉤實作 5 步驟 (5-Step Decoupling SOP)

當 AI Agent 引導團隊進行市場攻擊或防禦設計時，執行以下 5 步驟嚴密工作流 26, 27, 28, 29：

* **Step 1: 確認目標客群及其 CVC (Identify Segment & CVC)**：列出目標顧客為獲得產品/服務所執行的全部連貫活動鏈 25, 26。  
* **Step 2: 將 CVC 活動分類 (Classify Activities)**：將活動歸類為「價值創造」、「價值收費」或「價值侵蝕」20, 26。  
* **Step 3: 找出弱連結 (Find Weak Links)**：識別顧客認為時間、精力或金錢成本過高（即產生「漏損」）的弱連結節點 26, 28, 33。  
* **Step 4: 切入打破弱連結 (Break the Link)**：設計專業化服務將該弱連結脫鉤，使顧客能以極低成本單獨執行該環節 26, 28。  
* **Step 5: 預測現行企業回應並預備防禦 (Predict Response & Prepare)**：  
* **再連結 (Recoupling)**：現行企業試圖強制將活動重新綑綁（往往違背顧客自由意願，代價高昂）31, 32。  
* **再平衡 (Rebalancing)**：現行企業順應顧客脫鉤渴望，調整收費結構，在價值創造的每個節點合理收費，消除漏損誘因 31, 32, 34。

## 五、 情境壓力測試與市場風險評估 (Scenario Stress Testing & MaRTM)

### 1\. What-if 外部情境注入

MCP Server 可向目前擬定的 BMC 圖板注入 5 大外部打擊情境，評估其脆弱度與適應力 89：

* **情境 1: 價格戰與免費替代者 (Competitor Free Offer)** 89。  
* **情境 2: 關鍵供應鏈中斷或成本大漲 (Supply Chain Disruption)** 89。  
* **情境 3: 法規與合規禁令 (Regulatory Ban / Fair Use Restriction)**。  
* **情境 4: 顧客流失率突升 (Customer Churn Spike)** 89。  
* **情境 5: 脫鉤者竊取價值創造環節 (Decoupling Attack)** 33, 89。

### 2\. 面臨脫鉤風險市場試算 (Market-at-Risk-to-Decoupling, MaRTM)

\$\$\\text{Decoupling Cost Delta} \= \\text{Decoupler Cost} \- \\text{Incumbent Cost} 47\$\$  
\$\$\\text{MaRTM} \= \\text{Decoupling Cost Delta} \\times \\text{Customer Price Sensitivity} 47\$\$  
AI Agent 透過衡量金錢、時間與人力三維成本差額，評估受攻擊的市場規模風險與轉移機率 24, 36, 47。

## 六、 假設矩陣與 Lean Validation 驗證藍圖 (Riskiest Assumptions)

在確定最終商業模式前，AI Agent 必須自動抽離圖板中的**最脆弱假設 (Riskiest Assumptions)**，建立驗證矩陣 88, 89：  
假設類別,關鍵問題,MVP 實驗設計 (Experiment Design)  
可行性 (Desirability),顧客是否真的有這個痛點且願意付費？,落地頁 (Landing Page) 預售、冒牌者 MVP (Wizard of Oz)。  
執行性 (Feasibility),關鍵活動與技術能否在預算內交付？,技術概念驗證 (PoC)、低代碼原型測試。  
生存性 (Viability),收益能否覆蓋成本？LTV 是否大於 3x CAC？,小規模開價付費測試、A/B 訂價測試。  

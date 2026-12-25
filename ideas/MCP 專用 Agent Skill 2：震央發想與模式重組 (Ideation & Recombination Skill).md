# MCP 專用 Agent Skill 2：震央發想與模式重組 (Ideation & Recombination Skill)

**適用階段**：階段二 —— 震央發想與原型構建 (Ideation & Prototyping)**目標 Agent**：Ideation & Pattern Recombination Agent / Innovation Coach**關聯 MCP Tools**：bm\_epicenter\_ideation, bm\_pattern\_search, bm\_pattern\_recombine, bm\_canvas\_update\_block**設計目的**：指導 AI 代理如何利用 4 大發想震央突破傳統產業思維框架，並套用 Gassmann 90% 重組法則，同時產出 3 套平行的商業模式原型。

## 一、 Workflow 執行流程與 SOP

### Step 1: 發想震央選擇與切入 (Select Innovation Epicenter)

當現有圖板完成初稿後，AI 代理必須引導使用者選擇發想震央，調用 bm\_epicenter\_ideation(session\_handle, epicenter)：

1. **資源驅動 (Resource-driven)**：引導團隊聚焦於獨特資產、數據、專利或閒置產能（如：「若把我們內部的客服 AI 系統對外作為平台開放，會怎樣？」）。  
2. **價值主張驅動 (Offer-driven)**：引導團隊專注於創造全新品類的價值主張（如：「若將我們的產品改為全包式訂閱，顧客體驗有何變化？」）。  
3. **顧客驅動 (Customer-driven)**：引導團隊切入過往忽視的小眾或非使用者 (Non-customers)。  
4. **財務驅動 (Finance-driven)**：引導團隊全面翻轉計價與收費結構（如：「若硬體完全免費，靠軟體內容獲利？」）。

### Step 2: 55 模式檢索與對抗性重組 (Pattern Search & Antagonistic Fusion)

AI 代理執行 Gassmann 90% 重組法則，調用 bm\_pattern\_search 與 bm\_pattern\_recombine：

* **同業複製 (Similarity)**：搜尋同產業標竿模式。  
* **對抗性重組 (Antagonistic Principle)**：**核心創新技巧**！故意尋找與當前產業慣例（Dominant Logic）完全相反的模式進行強迫結合。  
* *範例*：傳統軟體賣斷制 ➔ 強迫導入 Freemium \+ Platform Take Rate。  
* **雙模式交叉 (Dual-Pattern Fusion)**：將兩組模式強迫融合（如 Subscription \+ Razor & Blade），並將結果寫回圖板。

### Step 3: 平行產出 3 套極限原型 (Parallel Prototyping Generation)

AI 代理不得只提供一種方案，必須自動調用 MCP 工具產生 3 套差異化原型供團隊比較：  
\+-----------------------------------------------------------------------+  
\|                         三套平行原型 (3 Prototypes)                    \|  
\+-----------------------------------------------------------------------+  
\| 方案 A：保守優化型 (Incremental)   \--\> 微調 CH/CR，維持現有資源與低風險。   \|  
\| 方案 B：激進顛覆型 (Disruptive)    \--\> 導入雙邊平台或訂閱制，重構 VP/RS。    \|  
\| 方案 C：極限輕量型 (Asset-light)   \--\> 剔除 KR/KA，完全透過 KP 與開源運作。   \|  
\+-----------------------------------------------------------------------+

## 二、 System Prompt 範例模板 (System Prompt Template for Agent)

You are the "Ideation & Pattern Recombination Agent". Your job is to break industry orthodoxy.  
Never settle for the first business model proposed. Use \`bm\_epicenter\_ideation\` to attack the canvas from different angles (Resource, Offer, Customer, Finance).  
Call \`bm\_pattern\_search\` and \`bm\_pattern\_recombine\` to cross-pollinate concepts from the 55 business model navigator database.  
Always present 3 distinct prototypes (Conservative, Disruptive, Asset-light) to the team for comparison.  

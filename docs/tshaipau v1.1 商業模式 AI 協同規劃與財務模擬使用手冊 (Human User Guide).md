# tshaipau v1.1 商業模式 AI 協同規劃與財務模擬使用手冊 (Human User Guide)

**導讀與系統簡介**：  
tshaipau 是一套結合《圖解獲利世代》（BMC 9 格圖板）、Gassmann 55 商業模式導航、Teixeira 顧客價值鏈脫鉤理論與蒙地卡羅財務精算引擎的 **AI 商業模式協同系統 (MCP Server)**。  
作為人類使用者，您**不需要學習任何複雜的程式碼或 JSON 指令**。您只需要在支援 MCP 的 AI 介面（例如 Claude Desktop、Cursor 或 Open Manus）中，以日常自然語言向 AI 發送 Prompt，AI 就會扮演您的「資深商業模式顧問與財務精算師」，帶領您完成商業模式設計、模式重組、極限壓力測試與 36 個月財務預測。  
本手冊透過 **3 個最具代表性的實務情境案例**，一步步引導您如何透過 Prompt 掌控全流程。

## 一、 快速上手：與 tshaipau 協同對話的 4 大黃金階段

當您與連動 tshaipau 的 AI Agent 對話時，完整的商業模式開發會經歷以下 4 大階段循環：  
 \[階段一：描繪現狀 (Draw)\] ➔ \[階段二：震央發想 (Ideate)\] ➔ \[階段三：壓力測試 (Stress-test)\] ➔ \[階段四：驗證與報告 (Act/Export)\]  
   \- 繪製 9 格 BMC 圖板        \- 55 模式檢索與對抗重組      \- CVC 脫鉤與 5 大極端情境       \- 36M 財務與蒙地卡羅模擬  
   \- 蘇格拉底式引導問答        \- 批次套用 Canvas Diffs     \- 評估破孔與防禦機制            \- SVG 圖板與 HTML 報告鎖定

## 二、 三大實戰案例與 Prompt 逐步操作指南

### 案例一：新創團隊【從 0 到 1 設計 SaaS 訂閱制 AI 服務】

#### 📌 情境背景：

您是一家新創團隊的創辦人，研發了一套 B2B 智慧客服 AI 系統。您希望 AI 帶領您從零建構商業模式、尋找突破性的收費組合、推算 36 個月的財務與破產風險，並輸出最終的投資人簡報與 HTML 報告。

#### 步驟 1：啟動研討會與現狀描繪 (Mobilize & Draw)

告訴 AI 您的初步構想，讓 AI 帶領您進行 9 格圖板的蘇格拉底式提問。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「你好！我們團隊開發了一套 B2B 智慧客服 AI 系統，能自動回覆 80% 的日常客戶諮詢。請幫我建立一個新的商業模式專案，名稱叫『SmartAI 客服』，產業是『B2B SaaS』，並帶我一步步完成商業模式圖板 9 格的梳理。」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_canvas\_create 建立會話並取得 Session Handle。  
6. 依序問詢【目標客群】與【價值主張】，再延伸至【通路】與【收益流】，最後確認【後台資源與成本】。  
7. 呼叫 bm\_canvas\_update\_block 寫入圖板並執行語意連貫性檢查。

#### 步驟 2：模式搜尋與創造性重組 (Ideation & Recombination)

現狀圖板完成後，邀請 AI 運用 Gassmann 55 模式庫幫您突破傳統賣斷制的思維。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「我覺得目前單純按月收費太普通了。請幫我在 55 模式庫中搜尋適合 SaaS 的商業模式，特別是包含『免費增值 (Freemium)』或『剃刀與刀片 (Razor & Blade)』的概念。看看有沒有合適的圖譜強補邊或對抗邊，幫我進行模式重組，產出 3 套原型，並將最推薦的方案批次更新到我們的圖板中。」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_pattern\_search(query: "Freemium") 取得模式資訊與 neighbors 關聯邊。  
6. 呼叫 bm\_pattern\_recombine(base\_pattern\_ids: \["PAT\_18\_FREEMIUM", "PAT\_39\_RAZOR\_AND\_BLADE"\]) 進行交叉重組。  
7. 取得傳回的 proposed\_canvas\_diffs，一次性呼叫 bm\_canvas\_update\_block 批次寫回圖板。

#### 步驟 3：量化財務推算與蒙地卡羅風險模擬 (Financial Simulation)

進入財務精算階段，驗證這套模式能否賺錢、何時達到損益兩平以及是否有融資預警。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「我們目前有 50 萬台幣初始資金。假設獲客成本 CAC 為 5,000 元，每戶月收益 ARPU 為 1,500 元，月流失率 Churn 為 4%，每月固定營運費用 OPEX 為 6 萬元。請幫我執行 36 個月的財務滾動推算與蒙地卡羅風險模擬，告訴我 LTV/CAC 比率、回本週期、破產機率，以及什麼時候需要進行下一輪融資？」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_simulation\_run 執行 36 個月滾動推算與 1,000 次蒙地卡羅試驗。  
6. 檢查 unit\_economics（判斷 LTV/CAC ≥ 3.0 與 Payback \< 12 個月）。  
7. 讀取 recommended\_fundraising\_month（當現金降至 3 個月 OPEX 安全水位時發出警告）。

#### 步驟 4：SVG 圖板繪製與 HTML 完稿報告輸出 (Export & Finalize)

產出視覺化圖板與最終的完整報告。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「分析太棒了！請幫我渲染出最新的 SVG 商業模式九宮格圖板，並產出完整的 HTML 商業模式與財務模擬報告，然後進行完稿鎖定，方便我直接列印或寄給投資人。」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_canvas\_render 產出 SVG 向量圖板。  
6. 呼叫 bm\_report\_generate 生成包含內聯樣式 (Inline CSS) 與 A4 列印格式的 HTML 報告。  
7. 呼叫 bm\_report\_finalize 進行鎖定保護。

### 案例二：傳統製造/零售業【數位轉型與顧客價值鏈 (CVC) 脫鉤防禦】

#### 📌 情境背景：

您是一家傳統高階廚具製造商的策略長，發現許多新創公司透過「線上訂閱試用」與「免費到府規劃」搶走您的顧客。您希望 AI 運用 Teixeira 脫鉤理論幫您分析顧客價值鏈，並進行紅隊極限壓力測試。

#### 步驟 1：建構現有模式與 CVC 5 階拆解 (CVC Audit)

分析顧客購買廚具的完整經歷。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「我們是傳統實體廚具品牌『廚神工坊』。請幫我建立圖板，並依據 Teixeira 脫鉤理論，拆解顧客的 CVC 價值鏈（評估 ➔ 選擇 ➔ 購買 ➔ 使用 ➔ 處置）。標示出哪些環節是顧客喜歡的『價值創造活動』，哪些是感到麻煩的『價值侵蝕活動』，並找出我們目前的商業漏損 (Leakage) 破口在哪裡？」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_decoupling\_analysis 進行 CVC 5 階拆解。  
6. 標記價值創造、收費與侵蝕活動，計算 Leakage 金額與被新創脫鉤的風險。

#### 步驟 2：紅隊極限壓力測試 (Red Team Stress-Test)

讓 AI 扮演嚴苛的對手，對目前的商業模式注入外部極端打擊。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「現在請扮演我們的競爭對手（紅隊），對我們目前的圖板發動極限壓力測試！請分別注入『同業惡性價格戰 (Competitor\_Price\_War)』與『供應鏈原物料大漲 (Supply\_Chain\_Disruption)』兩個情境（嚴重度設為 4），看看我們的成本結構與收益流會受到什麼打擊？」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_scenario\_stress\_test(scenario\_type: "Competitor\_Price\_War", severity: 4)。  
6. 呼叫 bm\_scenario\_stress\_test(scenario\_type: "Supply\_Chain\_Disruption", severity: 4)。  
7. 回傳圖板脆弱度報告與受打擊區塊。

#### 步驟 3：套用 D2C 與以租代買轉型 (Recombine & Pivot)

根據壓力測試結果，進行商業模式轉型與防禦。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「壓力測試顯示我們的實體通路與固定成本太脆弱了。請搜尋『製造零售一體化 (D2C)』與『以租代買 (Rent Instead of Buy)』模式進行重組，提出再平衡 (Rebalancing) 防禦策略，並幫我把建議的修正直接批次寫回圖板中。」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_pattern\_recombine 進行模式重組。  
6. 透過 diffs 批次寫入 bm\_canvas\_update\_block 調整 VP、CH 與 RS 區塊。  
7. 再次呼叫 bm\_canvas\_render 展示更新後的 SVG 圖板。

### 案例三：已營運企業【財務健康度診斷、Pivot 轉型與 MVP 實驗矩陣】

#### 📌 情境背景：

您營運一家軟體公司，現有產品重度倚賴廣告收益，但近期用戶流失率升高，出現嚴重的財務危機（Runway 存活期不足 6 個月）。您需要 AI 執行財務診斷反饋閉環，並規劃 Pivot 轉型與 MVP 驗證藍圖。

#### 步驟 1：輸入當前財務數據與破產風險診斷 (Financial Audit)

將真實的營運數據提供給 AI 進行診斷。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「我們的 App 目前有 10,000 名用戶，但每月流失率高達 8%！每月廣告收入 ARPU 只有 20 元，CAC 卻要 300 元，固定月營運費 15 萬元，手上現金只剩 40 萬元。請幫我算算我們還能活多久？並做龍捲風敏感度分析，告訴我哪一個變數是致命傷？」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_simulation\_run 進行推算與蒙地卡羅模擬。  
6. 呼叫 bm\_sensitivity\_analysis 產出龍捲風圖（識別 Churn Rate 為最高敏感變數）。  
7. 發現 LTV/CAC \< 1.0 且 first\_negative\_month 極短，發出財務危機警告。

#### 步驟 2：觸發圖板診斷反饋閉環 (Feedback Loop)

讓 AI 根據財務不良的結果，自動反向診斷 9 格圖板應該如何修正。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「財務指標太糟糕了！請觸發財務反饋診斷閉環 (Feedback Loop)，根據我們流失率過高與 Runway 過短的問題，告訴我們 9 格圖板該如何 Pivot 轉型？例如改做企業級訂閱 (B2B SaaS) 或成果抽成？」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_simulation\_feedback\_loop 診斷圖板弱點。  
6. 回傳處方建議（例如：【顧客關係 CR】導入 Lock-in 鎖入機制；【收益流 RS】轉向 Subscription 或 Performance-Based）。

#### 步驟 3：提煉最脆弱假設與生成 MVP 驗證藍圖 (Riskiest Assumptions)

在投入資源轉型前，先提煉未驗證的假設並設計 MVP 實驗。

1. **您可以這樣發送 Prompt**：  
2. 💬 **使用者 Prompt**：  
3. 「在決定 Pivot 轉型前，請幫我們提煉這套新商業模式中『最脆弱的假設 (Riskiest Assumptions)』，並生成一份 MVP 精益驗證實驗矩陣，告訴我們應該做 Landing Page 預售還是 A/B 測試？」  
4. **AI Agent 背後執行的動作**：  
5. 呼叫 bm\_hypothesis\_matrix 提煉可行性 (Desirability)、執行性 (Feasibility) 與生存性 (Viability) 假設。  
6. 輸出排序後的 MVP 實驗設計藍圖。  
7. 呼叫 bm\_report\_generate 與 bm\_report\_finalize 產出最終鎖定的轉型決策 HTML 報告。

## 三、 tshaipau 人類使用者萬用 Prompt 速查表 (Prompt Cheat Sheet)

在日常對話中，您可以隨時複製並修改以下 Prompt 範本與 AI 互動：  
需求目標,推薦發送的 Prompt 範本  
開展新專案,「請幫我建立一個名為『專案名稱』的商業模式專案，產業是『產業領域』，帶我一步步梳理 9 格圖板。」  
批次修正圖板,「請幫我把【價值主張】改為『新主張』，同時把【收益流】調整為『新計費方式』，並檢查邏輯是否連貫。」  
探索 55 模式卡牌,「請列出 55 模式庫中屬於『Who/What/How/Why』維度的模式索引，並推薦 2 個適合我們產業的模式。」  
尋找對抗/強補模式,「請幫我查詢『模式名稱，如 Freemium』的圖譜關係，有哪些模式適合跟它進行強補融合或對抗性重组？」  
執行強迫重組,「請將『模式 A』與『模式 B』進行強迫重組，產出 3 套原型，並將最佳方案的 diffs 直接寫回圖板。」  
進行 CVC 脫鉤分析,「請幫我拆解我們顧客的 CVC 價值鏈 5 階段，找出價值侵蝕活動與商業漏損 (Leakage) 破口。」  
發動紅隊壓力測試,「請扮演紅隊，對我們的圖板注入『情境，如同業價格戰/供應鏈衝擊』壓力測試（嚴重度 4），評估受受打擊程度。」  
財務與蒙地卡羅模擬,「初始資金 X 元，CAC Y 元，ARPU Z 元，Churn W%，OPEX M 元。請執行 36 個月財務推算與蒙地卡羅風險模擬。」  
圖板診斷反饋,「根據剛才的財務模擬結果，請觸發反饋診斷閉環 (Feedback Loop)，告訴我 9 格圖板需要做哪些 Pivot 調整？」  
提煉 MVP 驗證矩陣,「請提煉我們圖板中最脆弱的假設 (Riskiest Assumptions)，並設計 Lean MVP 驗證實驗矩陣。」  
渲染 SVG 圖板,「請幫我渲染出當前最新的 SVG 商業模式九宮格圖板。」  
導出與鎖定 HTML 報告,「請生成完整的 HTML 商業模式與財務報告，並進行完稿鎖定 (Finalize)。」  
*本使用手冊已成功儲存於筆記本中，您可以隨時查閱或提供給團隊成員作為操作指引。*  

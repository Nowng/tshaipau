將《圖解獲利世代》（*Business Model Generation*）中團隊透過研討會（Workshop）討論、視覺化思考（Visual Thinking）、原型製作（Prototyping）、故事敘述（Storytelling）與情境分析（Scenarios）來開發新商業模式的過程轉換為 **AI Agent 工具**，關鍵在於將 AI 從傳統的「問答機器人」提升為\*\*「商業模式引導師（Facilitator）與協同設計教練」\*\* 1-3。  
以下為專為 AI Agent 設計的完整架構，包含**互動流程**、\*\*MCP Tools（底層 API 功能）\*\*與 **Agent Skills（引導工作流）**：

### 一、 AI Agent 互動流程與架構設計 (Agentic Flow)

在《圖解獲利世代》中，團隊討論的核心是利用\*\*商業模式圖板（Business Model Canvas, BMC）\*\*作為共同語言 1, 2，並經歷「把握現狀（Draw）➔ 重新評估（Reflect）➔ 進行修正（Revise）➔ 執行驗證（Act）」等步驟 3。  
AI Agent 將以此 4 階段循環引導團隊：  
\[階段一：動員與現狀描繪\] ➔ \[階段二：震央發想與視覺原型\] ➔ \[階段三：情境壓力測試\] ➔ \[階段四：故事化與驗證腳本\]  
   (Mobilize & Draw)          (Ideation & Prototyping)         (Scenarios & Reflect)       (Storytelling & Act)

1. **階段一：現狀描繪 (Draw & Understand)**：AI 協助團隊定義起點，劃分現有事業或新想法的 9 大區塊（目標客群、價值主張、通路、顧客關係、收益流、關鍵資源、關鍵活動、關鍵夥伴、成本結構）1, 4。  
2. **階段二：震央發想與原型構建 (Ideation & Prototyping)**：AI 引導團隊從不同「發想震央」（資源驅動、價值主張驅動、顧客驅動、財務驅動）進行激進式腦力激盪，並快速製作多套低保真原型 3, 5。  
3. **階段三：情境壓力測試 (Scenarios & Reflect)**：AI 導入外部市場變異或「What-if」挑戰情境，評估圖板的妥適性與盲點 3, 6。  
4. **階段四：故事化與驗證行動 (Storytelling & Act)**：AI 將抽象圖板轉化為顧客視角的故事，並提煉出最關鍵的待驗證假設（Hypotheses），設計 MVP 實驗 3, 6。

### 二、 MCP Tools 設計 (Model Context Protocol Tools)

MCP Tools 是 AI Agent 與外部環境、畫布繪製介面、資料庫及模擬引擎溝通的底層介面：  
MCP Tool 名稱,功能描述,輸入/輸出範例 (JSON/Data)  
mcp\_canvas\_visualizer,"動態繪製與更新 9 格商業模式圖板（BMC），支援即時新增/移動卡片、標示顏色與關聯連線 1, 7。","Input: { action: ""update\_block"", block: ""Value\_Proposition"", content: ""..."" } Output: 傳回更新後的 Canvas 視覺化 JSON 與圖片渲染連結。"  
mcp\_bm\_pattern\_search,"檢索與比對經典商業模式資料庫（如 55 模式導航、脫鉤理論、獲利世代模式庫），提供跨界重組建議 8, 9。","Input: { target\_industry: ""Education"", current\_model: ""Subscription"" } Output: 推薦適合重組的模式清單（如 Razor & Blade, Freemium）10, 11。"  
mcp\_scenario\_simulator,"輸入極端情境條件（如「主力原料上漲 50%」、「龍頭發動價格戰」），模擬 9 格圖板的受打擊程度與財務衝擊 3, 6。","Input: { scenario: ""Competitor\_Free\_Offer"", target\_block: ""Revenue\_Streams"" } Output: 脆弱度分析報告與調適策略建議。"  
mcp\_storyboard\_generator,將結構化的 9 格圖板自動轉化為故事腳本或顧客旅程圖（Persona Storyboard），便於向團隊或投資人展示。,"Input: { canvas\_id: ""bm\_101"", perspective: ""Customer\_Journey"" } Output: 產出圖像化/文字化故事腳本與情境對話。"  
mcp\_hypothesis\_matrix,提煉商業模式圖板中的「未驗證假設（Assumptions）」，並根據風險度與不確定性產出優先測試矩陣 6。,Input: { canvas\_data: {...} } Output: 排序後的假說清單與建議的 MVP 測試實驗設計。

### 三、 Agent Skills 設計 (Agentic Workflows)

Skills 是封裝在 Agent 内的高階思考框架與工作坊引導 SOP，引導 Agent 在不同研討會環節展現專業引導能力：

#### 1\. bm-facilitator-skill (會議引導師 Skill)

* **目的**：主控討論節奏，使用**蘇格拉底式提問法（Socratic Questioning）**，防止團隊急於下結論或陷於傳統思維 2, 12。  
* **工作流規範**：  
* 當使用者輸入模糊想法時，不直接給答案，而是詢問：「這個價值主張解決了目標客群的哪一個具體痛點？」1, 13  
* 確保 9 個區塊之間具有邏輯連貫性（例如：昂貴的通路是否有對應的高毛利收益流支援）1, 4。

#### 2\. epicenter-ideation-skill (震央發想與異界重組 Skill)

* **目的**：打破產業主導邏輯（Dominant Industry Logic），引導團隊從不同起點發想 14, 15。  
* **工作流規範**：  
* **資源驅動**：如果我們現有資產做為起點，能創造什麼新服務？1, 16  
* **顧客驅動**：如果從完全未被滿足的顧客渴望切入，圖板會如何改變？1, 13  
* **模式重組**：自動套用 Gassmann 55 模式或 Teixeira 脫鉤模式進行強迫聯想 8, 9, 17。

#### 3\. bm-prototyping-skill (快速原型拆解 Skill)

* **目的**：貫徹《獲利世代》中「不要太快愛上第一個點子」的原則，引導團隊同時構建 3 套完全不同的商業模式原型 3。  
* **工作流規範**：  
* **方案 A（保守型）**：優化現有營運流程的漸進式創新。  
* **方案 B（顛覆型）**：採用訂閱或平台雙邊市場的激進式創新 10, 18。  
* **方案 C（極限型）**：去除所有非核心環節的極簡低成本創新。

#### 4\. storytelling-narrative-skill (商業模式故事化 Skill)

* **目的**：將冷冰冰的表格轉換為生動的故事，讓抽象商業邏輯變得具體且易於溝通 2。  
* **工作流規範**：  
* **顧客視角故事**：「遇見小明（目標客群），他面臨 X 痛點，直到使用我們的價值主張...」1, 13  
* **公司視角故事**：「為了交付這個價值，我們的後台關鍵活動與夥伴如何運作...」1, 4

#### 5\. decoupling-stress-test-skill (脫鉤與風險壓力測試 Skill)

* **目的**：針對擬定好的商業模式進行挑錯與極限測試 3, 6。  
* **工作流規範**：  
* 審視顧客價值鏈（評估 ➔ 選擇 ➔ 購買 ➔ 使用 ➔ 處置）中是否存在被對手脫鉤的破口 8, 19。  
* 自動檢查 4 大風險領域：市場風險、營運風險、財務風險、競爭對手反應 6。

💡 我可以為您將上述的 **MCP Tools** 寫成完整的 **JSON-Schema 規範文檔**，或是為 **bm-facilitator-skill** 撰寫詳細的 Prompt 系統指令，您想先推進哪一個部分？  

# MCP 專用商業模式理論與核心框架庫 (Theoretical Frameworks & Models)

**設計目的**：本 Note 彙整書籍中關於商業模式的核心理論、結構模型與視覺化繪製規律，專供 AI Agent (MCP Tool) 理解商業模式本質、進行語意解析與圖板運算。

## 一、 Osterwalder 商業模式圖板 (Business Model Canvas, BMC 9 Blocks)

根據 Alexander Osterwalder 與 Yves Pigneur 之《圖解獲利世代實戰操作手冊》，商業模式描述組織如何**創造價值、傳遞價值與獲取價值**的理性思考。在 MCP 工具中，BMC 9 格區塊結構為基礎資料模型 9, 11, 133：

### 1\. 9 大基礎區塊 (Building Blocks) 定義

1. **目標客群 (Customer Segments, CS)**：組織所服務的一或多個個體或組織族群 29, 31。  
2. **價值主張 (Value Propositions, VP)**：為特定目標客群創造價值的產品或服務套件，解決顧客痛點或滿足其需求 29。  
3. **通路 (Channels, CH)**：如何與目標客群溝通並傳遞價值主張的管道（溝通、分銷、銷售）29。  
4. **顧客關係 (Customer Relationships, CR)**：與特定目標客群建立與維繫的關係型態（如自動化服務、專屬協助、社群）29。  
5. **收益流 (Revenue Streams, RS)**：自各目標客群成功獲取的現金流（需減去成本計算利潤）29。  
6. **關鍵資源 (Key Resources, KR)**：產出價值主張、接觸市場、維繫關係與獲取收益所需的核心資產（實體、智慧財產、人力、金融）29。  
7. **關鍵活動 (Key Activities, KA)**：維持商業模式運作企業必須執行的最重要行動（製造、問題解決、平台/網絡運作）29。  
8. **關鍵合作夥伴 (Key Partners, KP)**：讓商業模式運作的供應商與合作夥伴網絡（合資、非競爭者策略聯盟、規模優勢供應鏈）29。  
9. **成本結構 (Cost Structure, CS)**：運作該商業模式所產生的所有成本總和 29。

### 2\. 圖板對稱性與邏輯約束 (Canvas Dynamics for AI Parsing)

* **右半邊（顧客與價值端）**：包含 CS、VP、CH、CR、RS，代表「市場與收入邏輯」32。  
* **左半邊（企業內部與成本端）**：包含 KP、KA、KR、CS，代表「營運效率與成本邏輯」32。  
* **中央橋樑 (VP)**：價值主張是連結左側營運能力與右側市場需求的軸心 32。  
* **AI 檢驗規律 (Integrity Check)**：  
* 每項 VP 必須明確連結至少一個 CS。  
* 每項 RS 必須有對應的 VP 與 CH 支撐。  
* 每項 KA 與 KR 必須能在 Cost Structure 中找到對應的費用因子。

## 二、 近藤哲生 3x3 視覺化商業模式圖解 (Kondo 3x3 Grid System)

根據近藤哲生《圖解商業模式 2.0》，商業模式圖解的核心在於限制資訊量，透過 **3x3 矩陣** 刪減次要細節，讓 AI 代理與使用者達成高效率溝通 132：

### 1\. 3x3 階層劃分

* **上層：使用者 (Users)** — 該事業經營與服務的對象（顧客、平台用戶、受益者）132。  
* **中層：事業 (Business)** — 該事業不可或缺的核心機制、產品、服務與金流/資訊流 132。  
* **下層：事業主 (Business Owner)** — 該事業的主體企業、關鍵夥伴或資源提供者 132。

### 2\. 資訊簡化與刪減規則 (Information Reduction Principles)

* **單一畫面 9 格限制**：強制將複雜的商業體系抽象化為 9 個關鍵要素 132。  
* **箭頭與金流標記**：用明確單向/雙向箭頭標示「價值創造流」與「金流 (Money Flow)」，使 AI 能自動辨識模式屬性（如 B2B2C、雙邊平台、免費補貼等）132。

## 三、 Gassmann 4D 神奇三角形 (Magic Triangle)

根據 Oliver Gassmann 等人《The Business Model Navigator》，商業模式由 4 個核心維度構成 96, 99, 122：

1. **誰 (Who)**：目標客戶（Who are our target customers?）99, 122。  
2. **什麼 (What)**：價值主張（What do we offer to customers?）99, 122。  
3. **如何 (How)**：價值鏈與營運架構（How do we produce our offerings?）99, 122。  
4. **為何 (Why)**：獲利機制與財務可行性（Why does the business model generate profit?）99, 124。

**神奇三角形法則**：4 個角相互緊密連結。調整其中任何一個角（例如改變收益機制 Why），必然強制促使其他三角（Who, What, How）進行適應性調整 100, 124。商業模式創新即代表**至少改變其中兩個維度** 97, 125。

## 四、 Teixeira 顧客價值鏈脫鉤理論 (Decoupling Theory & CVC)

根據 Thales Teixeira《解構顧客價值鏈》，數位顛覆是由**消費者行為改變**驅動，而非純技術驅動。新創公司透過切入並「脫鉤 (Decouple)」傳統企業的顧客價值鏈來顛覆市場 13, 14。

### 1\. 顧客價值鏈 5 大階梯 (Customer Value Chain, CVC)

顧客為滿足需求所經歷的完整活動鏈：  
\$\$\\text{Evaluate (評估)} \\longrightarrow \\text{Choose (選擇)} \\longrightarrow \\text{Pay (購買/支付)} \\longrightarrow \\text{Use (使用)} \\longrightarrow \\text{Dispose (處置)} 16, 21, 45\$\$

### 2\. 3 大顧客活動類型 (Customer Activity Taxonomy)

顧客將 CVC 中的所有活動視為以下三者之一：

1. **價值創造活動 (Value-Creating Activities)**：為顧客帶來實質效益與滿意度的活動（如：觀賞精彩影片、享受美食、搭乘車輛）20, 24。  
2. **價值收費活動 (Value-Charging Activities)**：企業為獲取價值而向顧客收取的代價（如：支付房租/車資、聆聽廣告）20, 24。  
3. **價值侵蝕活動 (Value-Eroding Activities)**：不創造價值也不直接收費，但消耗顧客時間、體力與心理成本的活動（如：親自去超市挑選排隊、填寫繁瑣表格、送修產品）20, 24。

### 3\. 脫鉤（Decoupling）的三種類型

* **脫鉤價值創造活動**：打破兩個價值創造活動間的連結（如 Twitch 只做「觀看遊戲直播」，將「開發遊戲」留給 EA）23。  
* **脫鉤價值收費活動**：打破價值創造與價值收費間的連結（如 Skype 允許免費網內通話，將收費轉移至撥打實體電話）23, 29。  
* **脫鉤價值侵蝕活動**：消除價值侵蝕活動與價值創造活動的連結（如 Steam 允許線上串流下載遊戲，消除前往實體門市購買的侵蝕活動）23。

### 4\. 漏損 (Leakage) 與消費者剩餘 (Consumer Surplus) 數學模型

* **商業漏損公式**：  
* \$\$\\text{Leakage}\_t \= \\text{Value Created}\_t \- \\text{Value Charged}\_t 33\$\$  
* 當某個 CVC 環節創造高價值但收費極低（或在其他時間點收費），即產生「漏損」，吸引脫鉤者切入桶子接水 33, 34。  
* **消費者剩餘公式**：  
* \$\$\\text{Consumer Surplus} \= \\text{Value Created} \- \\text{Value Charged} 34, 35\$\$  
* 脫鉤者勝出的關鍵：使顧客在脫鉤方案中獲得更高的「消費者剩餘」（減省金錢、時間或人力成本）24, 35, 47。

## 五、 Adam Bock 商業模式架構與交易設計 (Transaction Architecture)

根據 Adam J. Bock《The Business Model Book》，商業模式由**資源 (Resources)** 與 **交易 (Transactions)** 組成 116：

### 3 大交易連通類型 (Transaction Types)

1. **內部交易 (Internal Transactions)**：連結企業內部的團隊、系統與資源 116。  
2. **外部交易 (External Transactions)**：發生於企業外部但影響價值創造的鏈路 116。  
3. **跨邊界交易 (Boundary-Spanning Transactions)**：連結企業內部資產與外部客戶/合作夥伴（如 Google Adsense, eBay 平台交易），此為商業模式創新的核心發動點 116。

## 六、 商業模式整體層次劃分 (Strategy / Operation / Revenue Models)

根據《商業模式大全》，完整的商業模式在 MCP 中可解析為三個漸進層次與情境假設 130：

1. **策略模式 (Strategy Model)**：定義供應什麼產品/服務、給哪些顧客、動用哪些資源與如何吸引顧客 130。  
2. **營運模式 (Operational Model)**：落實策略模式所需的業務流程結構與主要執行活動 130。  
3. **收益模式 (Revenue Model)**：事業活動的獲利方法、單價、成本結構與獲利規模 130。  
4. **情境 (Scenarios / Assumptions)**：整個事業能夠成立的外部前提與內部假設 130。


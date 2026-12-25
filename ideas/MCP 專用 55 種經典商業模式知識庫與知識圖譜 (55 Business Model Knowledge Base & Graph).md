# MCP 專用 55 種經典商業模式知識庫與知識圖譜 (55 Business Model Knowledge Base & Graph)

**設計目的與應用說明**：  
本 Note 完整收錄聖加侖大學 Oliver Gassmann 教授等人於《The Business Model Navigator》（商業模式創新設計大全）提出的 **經典 55 種商業模式卡牌 (Pattern Cards)**。  
本文件同時設計為 **Markdown 格式知識庫 (Knowledge Base)** 與 **圖譜結構規範 (Knowledge Graph Schema)**，讓開發 Agent 既可直接作為 LLM RAG 知識庫查詢，亦能解析為 Node-Edge 節點資料（例如匯入 Neo4j 或圖資料庫），以供 MCP Server 中的 bm\_pattern\_search 與 bm\_pattern\_recombine 工具進行檢索、篩選、比對與創造性重組。

## 一、 知識圖譜 Schema 設計與鏈結關係定義 (Graph Schema)

### 1\. 節點 (Node) 欄位定義

每個商業模式節點包含以下屬性：

* id：模式唯一識別碼（如 PAT\_01\_ADD\_ON）。  
* name\_zh / name\_en：中英文模式名稱。  
* magic\_triangle：神奇三角形 4D 主驅動維度（Who / What / How / Why）。  
* core\_concept：核心運作機制摘要。  
* representative\_companies：代表性企業與歷史/現代案例。  
* relationships：與其他模式的關聯邊 (Edges)。

### 2\. 邊 (Edge) 關係分類

* COMBINES\_WELL\_WITH (強補適應)：常與該模式進行雙模式交叉融合。  
* OPPOSITE\_TO (對抗性反轉)：與該模式邏輯相反，可用於對抗性重組。  
* EVOLVED\_FROM (衍生演化)：從某傳統模式演化而來。

## 二、 55 種商業模式完整知識庫 (55 Business Model Pattern Index)

### 【類別一：價值主張與產品服務創新 (What Dimension \- 11 Patterns)】

#### 1\. PAT\_01\_ADD\_ON (附加模式 / Add-On)

* **中文名稱**：附加商業模式  
* **英文名稱**：Add-on  
* **4D 維度**：What / Why (價值主張與收益拆解) 105, 114  
* **核心概念**：核心產品以極具競爭力的低價提供，但對各項附加功能、配件或增值服務單獨收取高額費用 47, 105。  
* **代表企業**：Ryanair (廉價航空)、酷航、現代車商選配 47, 105。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_31\_NO\_FRILLS；OPPOSITE\_TO ➔ PAT\_15\_FLAT\_RATE 47。

#### 2\. PAT\_14\_EXPERIENCE\_SELLING (體驗式銷售 / Experience Selling)

* **中文名稱**：體驗式銷售商業模式  
* **英文名稱**：Experience Selling  
* **4D 維度**：What / Who (情感體驗價值) 105, 114  
* **核心概念**：產品或服務的價值主要透過為顧客創造難忘、具情感吸引力的體驗來提升，從而獲得高溢價 105, 114。  
* **代表企業**：Starbucks, Harley-Davidson, Disney 105, 114。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_53\_ULTIMATE\_LUXURY 109, 115。

#### 3\. PAT\_15\_FLAT\_RATE (固定費用 / 吃到飽 / Flat Rate)

* **中文名稱**：固定費用模式  
* **英文名稱**：Flat Rate  
* **4D 維度**：What / Why (消除使用焦慮) 48, 105  
* **核心概念**：顧客支付單一固定費用後，可在特定時間內無限次使用產品或服務，利用輕度使用者補貼重度使用者 48, 105。  
* **代表企業**：Netflix (早期), 電信無限上網, 自助餐 (Buffet) 48, 105。  
* **圖譜關係**：OPPOSITE\_TO ➔ PAT\_35\_PAY\_PER\_USE；COMBINES\_WELL\_WITH ➔ PAT\_48\_SUBSCRIPTION 48, 108。

#### 4\. PAT\_16\_FRACTIONAL\_OWNERSHIP (分式產權 / Fractional Ownership)

* **中文名稱**：分式產權商業模式  
* **英文名稱**：Fractional Ownership  
* **4D 維度**：What / How (資產所有權切分) 62, 105  
* **核心概念**：將高單價昂貴資產的所有權或使用權拆分為無數小份額，供多人共同購買與分時共享 62, 105。  
* **代表企業**：NetJets (私人飛機分時產權), Timeshare 渡假村 62, 105。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_40\_RENT\_INSTEAD\_OF\_BUY 62, 108。

#### 5\. PAT\_30\_MASS\_CUSTOMISATION (大規模定製 / Mass Customisation)

* **中文名稱**：大規模定製模式  
* **英文名稱**：Mass Customisation  
* **4D 維度**：What / How (模組化客製) 106, 114  
* **核心概念**：結合大批量生產的規模經濟效益與客製化產品的彈性，以相對合理的價格提供滿足個人偏好的產品 106, 114。  
* **代表企業**：Dell, Nike By You, MiAmore 106, 114。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_54\_USER\_DESIGN 106, 109。

#### 6\. PAT\_31\_NO\_FRILLS (平價服務 / 簡配 / No Frills)

* **中文名稱**：平價服務模式  
* **英文名稱**：No Frills  
* **4D 維度**：What / How (極致減法) 106, 114  
* **核心概念**：去掉所有非必要的附加服務與極致裝飾，專注於提供最基礎的核心功能，以最低價格吸引價格敏感型顧客 106, 114。  
* **代表企業**：Aldi, Southwest Airlines, McFit 106, 114。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_01\_ADD\_ON 47, 105。

#### 7\. PAT\_47\_SOLUTION\_PROVIDER (解決方案提供者 / Solution Provider)

* **中文名稱**：解決方案提供者模式  
* **英文名稱**：Solution Provider  
* **4D 維度**：What / Who (一站式服務) 106, 115  
* **核心概念**：從單純販售產品轉為整合產品與相關服務，提供一站式包辦的整體解決方案，鎖定顧客並提升營收 106, 115。  
* **代表企業**：IBM (轉型後), Hilti (工具租賃與管理) 106, 115。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_38\_PERFORMANCE\_BASED\_CONTRACTING 106, 108。

#### 8\. PAT\_53\_ULTIMATE\_LUXURY (極致奢侈 / Ultimate Luxury)

* **中文名稱**：極致奢侈模式  
* **英文名稱**：Ultimate Luxury  
* **4D 維度**：What / Who (高尊榮溢價) 107, 115  
* **核心概念**：專注於極高收入階層，以極致品質、獨特性、手工藝與極高價格打造象徵身份與地位的奢華產品 107, 115。  
* **代表企業**：Hermès, Rolls-Royce, Bugatti 107, 115。  
* **圖譜關係**：OPPOSITE\_TO ➔ PAT\_50\_TARGET\_THE\_POOR；COMBINES\_WELL\_WITH ➔ PAT\_14\_EXPERIENCE\_SELLING 107, 109。

#### 9\. PAT\_54\_USER\_DESIGN (使用者設計 / User Design)

* **中文名稱**：使用者設計模式  
* **英文名稱**：User Design  
* **4D 維度**：What / How (群眾共創) 107, 115  
* **核心概念**：顧客本身成為創作者與設計者，企業提供平台與基建，將使用者設計的產品製造並進行商業化分潤 107, 115。  
* **代表企業**：Threadless, LEGO Ideas 107, 115。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_09\_CROWDSOURCING 53, 105。

#### 10\. PAT\_55\_WHITE\_LABEL (白標代工 / White Label)

* **中文名稱**：白標模式  
* **英文名稱**：White Label  
* **4D 維度**：What / How (無品牌生產) 58, 107  
* **核心概念**：企業專注於製造標準化高質量產品，不使用自家品牌，而是讓合作夥伴貼上其品牌標籤進行銷售 58, 107。  
* **代表企業**：Foxconn, 申洲國際, 屈臣氏自有品牌代工廠 58, 107。  
* **圖譜關係**：OPPOSITE\_TO ➔ PAT\_22\_INGREDIENT\_BRANDING 106, 108。

#### 11\. PAT\_29\_MAKE\_MORE\_OF\_IT (大加利用 / Make More of It)

* **中文名稱**：附加值商業模式 / 大加利用  
* **英文名稱**：Make More of It  
* **4D 維度**：What / How (副產品/核心資源資產化) 106, 114  
* **核心概念**：將內部產生的專用技術、數據或營運資產複製並包裝為獨立產品，銷售給外部第三方 90, 106。  
* **代表企業**：Amazon AWS (將內部 IT 基建對外售予全球) 90, 106。  
* **圖譜關係**：EVOLVED\_FROM ➔ 內部營運能力外部化 90。

### 【類別二：營運與價值鏈架構創新 (How Dimension \- 14 Patterns)】

#### 12\. PAT\_02\_AFFILIATION (聯盟行銷 / Affiliation)

* **中文名稱**：聯盟商業模式  
* **英文名稱**：Affiliation  
* **4D 維度**：How / Who (外部推廣夥伴) 105, 114  
* **核心概念**：企業利用第三方（部落客、網紅、聯盟網站）幫忙推廣與銷售產品，成功促成交易後按比例給予佣金獎勵 105, 114。  
* **代表企業**：Amazon Associates, 蝦皮分銷 105, 114。

#### 13\. PAT\_03\_AIKIDO (合氣道 / Aikido)

* **中文名稱**：合氣道模式  
* **英文名稱**：Aikido  
* **4D 維度**：How / What (借力打力) 61, 105  
* **核心概念**：將競爭對手引以為傲的核心優勢轉化為其負擔或缺點，向市場提供截然不同的價值主張與成本結構 61, 105。  
* **代表企業**：Nintendo Wii, Swatch, Cirque du Soleil 61, 105。  
* **圖譜關係**：OPPOSITE\_TO ➔ 同業軍備競賽 61。

#### 14\. PAT\_05\_BARTER (物物交換 / Barter)

* **中文名稱**：物物交換商業模式  
* **英文名稱**：Barter  
* **4D 維度**：How / Why (非現金交易) 105, 114  
* **核心概念**：交易雙方不使用現金，而是直接透過互相提供產品、服務或資源進行等值交換 105, 114。  
* **代表企業**：Pazkn, 廣告版面換商品 105, 114。

#### 15\. PAT\_09\_CROWDSOURCING (眾包 / Crowdsourcing)

* **中文名稱**：眾包模式  
* **英文名稱**：Crowdsourcing  
* **4D 維度**：How (群眾外包) 53, 105  
* **核心概念**：將傳統由員工執行的研發、內容創作或營運任務外包給廣大不特定的網際網路大眾 53, 105。  
* **代表企業**：Wikipedia, Waze, InnoCentive 53, 105。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_54\_USER\_DESIGN 107, 115。

#### 16\. PAT\_22\_INGREDIENT\_BRANDING (成分品牌 / Ingredient Branding)

* **中文名稱**：成分品牌商業模式  
* **英文名稱**：Ingredient Branding  
* **4D 維度**：How / What (品牌中之品牌) 106, 114  
* **核心概念**：將產品中的關鍵零組件或成分進行獨立品牌化與推廣，進而拉動終端消費者指定購買含有該成分的成品 106, 114。  
* **代表企業**：Intel (Intel Inside), Gore-Tex, Shimano 106, 114。

#### 17\. PAT\_23\_INTEGRATOR (整合者 / Integrator)

* **中文名稱**：整合者商業模式  
* **英文名稱**：Integrator  
* **4D 維度**：How (全鏈路控制) 57, 106  
* **核心概念**：企業掌控並營運價值鏈中的絕大部分環節（研發、生產、銷售、物流），以獲得高品質與全鏈路效益 57, 106。  
* **代表企業**：Tesla, ExxonMobil 57, 106。  
* **圖譜關係**：OPPOSITE\_TO ➔ PAT\_34\_ORCHESTRATOR 54, 106。

#### 18\. PAT\_24\_LAYER\_PLAYER (單一業務 / 層級專家 / Layer Player)

* **中文名稱**：單一業務商業模式  
* **英文名稱**：Layer Player  
* **4D 維度**：How (專業化分工) 106, 114  
* **核心概念**：專注並精通於跨多個產業或價值鏈中特定某一階層的單一專業服務，達成極高規模經濟與專業壁壘 106, 114。  
* **代表企業**：TSMC (晶圓代工), PayPal (支付層) 58, 106。

#### 19\. PAT\_32\_OPEN\_BUSINESS (開放式創新 / Open Business)

* **中文名稱**：開放式創新模式  
* **英文名稱**：Open Business  
* **4D 維度**：How (跨邊界研發) 51, 106  
* **核心概念**：主動整合外部合作夥伴、學術機構或競爭對手的研發資源與知識，同時將內部閒置技術對外授權 51, 106。  
* **代表企業**：Procter & Gamble (Connect \+ Develop) 51, 106。

#### 20\. PAT\_33\_OPEN\_SOURCE (開源創新 / Open Source)

* **中文名稱**：開源創新模式  
* **英文名稱**：Open Source  
* **4D 維度**：How / Why (開源生態) 51, 106  
* **核心概念**：核心產品/技術源碼免費開放給全球社群共同維護，圍繞生態提供企業級託管、安全與技術支援服務 51, 106。  
* **代表企業**：Red Hat, MongoDB, Automattic (WordPress) 51, 106。

#### 21\. PAT\_34\_ORCHESTRATOR (指揮家 / 協調者 / Orchestrator)

* **中文名稱**：指揮家模式  
* **英文名稱**：Orchestrator  
* **4D 維度**：How (輕資產網路編排) 54, 106  
* **核心概念**：企業將價值鏈中的非核心環節大幅外包，專注於協調與編排廣大合作夥伴與供應鏈網絡 54, 106。  
* **代表企業**：Li & Fung (利豐), Nike (製造完全外包) 54, 106。  
* **圖譜關係**：OPPOSITE\_TO ➔ PAT\_23\_INTEGRATOR 57, 106。

#### 22\. PAT\_42\_REVERSE\_ENGINEERING (逆向工程 / Reverse Engineering)

* **中文名稱**：逆向工程商業模式  
* **英文名稱**：Reverse Engineering  
* **4D 維度**：How (競品解構學習) 106, 115  
* **核心概念**：透過拆解與分析競爭對手的成功產品，提取其核心技術與設計原理，快速開發出同等性能但成本更低之產品 106, 115。  
* **代表企業**：早期日本與韓國製造商、模仿者品牌 106, 115。

#### 23\. PAT\_45\_SELF\_SERVICE (自助服務 / Self-Service)

* **中文名稱**：自助服務模式  
* **英文名稱**：Self-Service  
* **4D 維度**：How / What (顧客自行操作) 106, 115  
* **核心概念**：將價值創造過程中的部分勞務轉移給顧客自行完成（如自己加油、結帳、組裝），企業得以大幅降低人力成本 106, 115。  
* **代表企業**：IKEA, 自助加油站, 麥當勞點餐機 106, 115。

#### 24\. PAT\_46\_SHOP\_IN\_SHOP (店中店 / Shop in Shop)

* **中文名稱**：店中店模式  
* **英文名稱**：Shop in Shop  
* **4D 維度**：How / Who (通路借力) 106, 115  
* **核心概念**：在另一個成熟零售商的門市或場域內租用專屬區域開設獨立專櫃，共享搜尋人流與基礎設施 106, 115。  
* **代表企業**：百貨公司內的 Sephora/Apple 專櫃 106, 115。

#### 25\. PAT\_51\_TRASH\_TO\_CASH (垃圾變現 / Trash to Cash)

* **中文名稱**：垃圾變現模式  
* **英文名稱**：Trash to Cash  
* **4D 維度**：How / What (廢棄物再造) 63, 107  
* **核心概念**：收集工業廢棄物、副產品或舊貨，經過技術再造 (Upcycling) 轉換為高附加價值的新產品 63, 107。  
* **代表企業**：Freitag (廢棄卡車帆布包), Ecover 63, 107。

### 【類別三：收益與財務結構創新 (Why Dimension \- 18 Patterns)】

#### 26\. PAT\_04\_AUCTION (拍賣 / Auction)

* **中文名稱**：拍賣商業模式  
* **英文名稱**：Auction  
* **4D 維度**：Why / What (動態定價) 105, 114  
* **核心概念**：產品或服務的最終價格不由賣方預先固定，而是透過買家出價競爭（或賣家競標）決定 105, 114。  
* **代表企業**：eBay, Google AdWords (關鍵字競價) 50, 105。

#### 27\. PAT\_06\_CASH\_MACHINE (取款機 / Cash Machine)

* **中文名稱**：取款機商業模式  
* **英文名稱**：Cash Machine  
* **4D 維度**：Why (負營運資本 / 預收現金) 105, 114  
* **核心概念**：透過極強的通路談判力，實現「先向顧客收取現金，後延後支付給供應商」，獲得龐大流動資金進行再投資 105, 114。  
* **代表企業**：Amazon (早期), Dell, 戴爾電腦 105, 114。

#### 28\. PAT\_07\_CROSS\_SELLING (交叉銷售 / Cross-Selling)

* **中文名稱**：交叉銷售商業模式  
* **英文名稱**：Cross-Selling  
* **4D 維度**：Why / What (客戶口袋深度) 105, 114  
* **核心概念**：利用已建立的顧客信任與銷售管道，向現有客戶推薦並銷售與原產品相關互補的其他產品或服務 105, 114。  
* **代表企業**：銀行 (信用卡+保險+房貸), IKEA (宜家餐廳+傢俱) 105, 114。

#### 29\. PAT\_08\_CROWDFUNDING (眾籌 / 集資 / Crowdfunding)

* **中文名稱**：眾籌模式  
* **英文名稱**：Crowdfunding  
* **4D 維度**：Why / How (群眾預售集資) 53, 105  
* **核心概念**：向廣大大眾預售尚未量產的產品概念，吸引資金挹注研發與生產，同時驗證市場需求 53, 105。  
* **代表企業**：Kickstarter, Indiegogo, 嘖嘖 53, 105。

#### 30\. PAT\_10\_CUSTOMER\_LOYALTY (客戶忠 loyalty / Customer Loyalty)

* **中文名稱**：客戶忠誠度商業模式  
* **英文名稱**：Customer Loyalty  
* **4D 維度**：Why / Who (長期留存獎勵) 105, 114  
* **核心概念**：透過積點、會員等級與長期獎勵計畫，提高顧客轉移成本，鎖定顧客重複購買 105, 114。  
* **代表企業**：飛行常客計畫 (Miles & More), 麥當勞會員積點 105, 114。

#### 31\. PAT\_11\_DIGITISATION (數位化 / Digitisation)

* **中文名稱**：數字化商業模式  
* **英文名稱**：Digitisation  
* **4D 維度**：Why / What (實體轉數位) 105, 114  
* **核心概念**：將傳統實體產品或服務轉換為數位位元（Bits），實現零邊際邊際複製與發行成本 105, 114。  
* **代表企業**：Adobe (實體光碟轉雲端 SaaS), Kindle, Spotify 44, 105。

#### 32\. PAT\_18\_FREEMIUM (免費增值 / Freemium)

* **中文名稱**：免費增值模式  
* **英文名稱**：Freemium  
* **4D 維度**：Why / What (免費拉客+高階收費) 43, 105  
* **核心概念**：基礎版本免費供廣大用戶使用，對高級功能、無廣告體驗或企業級安全收取付費訂閱 43, 105。  
* **代表企業**：Spotify, Dropbox, LinkedIn, Slack 43, 105。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_48\_SUBSCRIPTION 43, 105。

#### 33\. PAT\_21\_HIDDEN\_REVENUE (隱性收入 / 廣告 / Hidden Revenue)

* **中文名稱**：隱性收入商業模式  
* **英文名稱**：Hidden Revenue  
* **4D 維度**：Why / Who (第三方買單 / 交叉補貼) 106, 114  
* **核心概念**：主要使用者免費使用服務，企業將使用者注意力或數據賣給第三方（如廣告主），由第三方支付營收 50, 106。  
* **代表企業**：Google, Facebook, JCDecaux (免費公車亭換廣告位) 50, 106。

#### 34\. PAT\_25\_LEVERAGE\_CUSTOMER\_DATA (客戶資料槓桿化 / Leverage Customer Data)

* **中文名稱**：客戶資料槓桿化商業模式  
* **英文名稱**：Leverage Customer Data  
* **4D 維度**：Why / How (數據變現) 106, 114  
* **核心概念**：收集、分析並加工龐大的顧客行為數據，將其轉換為市場洞察銷售給第三方或進行精準行銷 106, 114。  
* **代表企業**：Google, Credit Karma, 信用卡巨頭 106, 114。

#### 35\. PAT\_26\_LICENSING (許可證經營 / 授權 / Licensing)

* **中文名稱**：許可證經營模式  
* **英文名稱**：Licensing  
* **4D 維度**：Why / What (智財授權) 106, 114  
* **核心概念**：專注於研發與保護專利、品牌或智慧財產 (IP)，透過向第三方發放使用授權並收取權利金 (Royalties) 獲利 106, 114。  
* **代表企業**：ARM (晶片架構授權), Qualcomm, Disney IP 授權 106, 114。

#### 36\. PAT\_27\_LOCK\_IN (鎖定 / Lock-in)

* **中文名稱**：鎖定模式  
* **英文名稱**：Lock-in  
* **4D 維度**：Why / How (高轉換成本) 59, 106  
* **核心概念**：透過專有標準、技術相容性或資料累積，大幅提高顧客換用競爭對手的轉移成本，確保長期重複收益 59, 106。  
* **代表企業**：Microsoft Office (.docx 格式生態), Apple iOS 生態 59, 106。

#### 37\. PAT\_28\_LONG\_TAIL (長尾 / Long Tail)

* **中文名稱**：長尾模式  
* **英文名稱**：Long Tail  
* **4D 維度**：Why / What (利基商品累積) 60, 106  
* **核心概念**：打破 80/20 法則，依靠數位化零庫存成本，銷售成千上萬單一銷量低的小眾商品，累積成龐大總收益 60, 106。  
* **代表企業**：Amazon (書籍庫存), Steam, Netflix 60, 106。

#### 38\. PAT\_35\_PAY\_PER\_USE (計費購買 / 按需付費 / Pay Per Use)

* **中文名稱**：計費購買模式  
* **英文名稱**：Pay Per Use  
* **4D 維度**：Why (以量計費) 45, 106  
* **核心概念**：不收取固定的買斷或固定月費，而是依據顧客實際的使用量（時間、流量、次數）精確扣款 45, 106。  
* **代表企業**：AWS, Car2Go, 計程車錶 45, 106。

#### 39\. PAT\_36\_PAY\_WHAT\_YOU\_WANT (隨心付 / 自由出價 / Pay What You Want)

* **中文名稱**：按需付費模式 / 隨心付  
* **英文名稱**：Pay What You Want  
* **4D 維度**：Why (買方自訂價格) 106, 115  
* **核心概念**：買方可以自由決定支付任意金額（甚至為零）來獲取產品或服務，依賴買方的誠實與情感認同 106, 115。  
* **代表企業**：Radiohead (In Rainbows 專輯發行), Humble Bundle 106, 115。

#### 40\. PAT\_38\_PERFORMANCE\_BASED\_CONTRACTING (績效契約 / Performance-based)

* **中文名稱**：績效契約模式  
* **英文名稱**：Performance-based Contracting  
* **4D 維度**：Why (成果分潤) 46, 106  
* **核心概念**：服務提供者不收取固定工時費，而是根據為客戶創造的實質量化成果（如節省的電費、增加的銷售額）按比例抽成 46, 106。  
* **代表企業**：ESCO 節能服務公司, 獵頭公司 46, 106。

#### 41\. PAT\_39\_RAZOR\_AND\_BLADE (剃刀與刀片 / Razor and Blade)

* **中文名稱**：剃刀和刀片模式  
* **英文名稱**：Razor and Blade  
* **4D 維度**：Why / What (低價硬體+高價耗材) 45, 106  
* **核心概念**：以低價甚至虧本出售基礎耐久硬體（剃刀），再以高毛利持續出售後續專用耗材（刀片）45, 106。  
* **代表企業**：Gillette, Nespresso, HP 印表機 45, 106。  
* **圖譜關係**：OPPOSITE\_TO ➔ PAT\_41\_REVERSE\_RAZOR\_AND\_BLADE (逆向剃刀) 46。

#### 42\. PAT\_40\_RENT\_INSTEAD\_OF\_BUY (以租代買 / Rent Instead of Buy)

* **中文名稱**：租賃模式  
* **英文名稱**：Rent Instead of Buy  
* **4D 維度**：Why / What (使用權替代所有權) 106, 115  
* **核心概念**：顧客不購買資產的所有權，而是租用其特定時間的使用權，降低初次資本投入門檻 106, 115。  
* **代表企業**：Sixt 租車, 機器設備租賃 106, 115。

#### 43\. PAT\_41\_REVENUE\_SHARING (收入共享 / Revenue Sharing)

* **中文名稱**：收入共享模式  
* **英文名稱**：Revenue Sharing  
* **4D 維度**：Why / How (互利分潤) 106, 115  
* **核心概念**：與價值鏈中的合作夥伴拆分最終獲得的營業收入，共擔風險並分享成功 106, 115。  
* **代表企業**：Apple App Store (30% 分潤), 電影發行商與影城 54, 106。

#### 44\. PAT\_43\_ROBIN\_HOOD (羅賓漢 / Robin Hood)

* **中文名稱**：羅賓漢式商業模式  
* **英文名稱**：Robin Hood  
* **4D 維度**：Why / Who (交叉補貼) 106, 115  
* **核心概念**：向富裕的客戶收取高額溢價，並利用該利潤交叉補貼向貧困或弱勢族群提供免費或低價服務 106, 115。  
* **代表企業**：Aravind Eye Care (印度眼科醫院), TOMS Shoes 106, 115。

#### 45\. PAT\_48\_SUBSCRIPTION (訂購 / 訂閱 / Subscription)

* **中文名稱**：訂購模式  
* **英文名稱**：Subscription  
* **4D 維度**：Why (經常性收益) 44, 106  
* **核心概念**：顧客定期（按月/按年）支付固定費用，以獲得產品或服務的持續使用權或定期交付 44, 106。  
* **代表企業**：Netflix, Salesforce, Dollar Shave Club 44, 106。  
* **圖譜關係**：COMBINES\_WELL\_WITH ➔ PAT\_18\_FREEMIUM 43, 105。

### 【類別四：目標客群與通路管道創新 (Who Dimension \- 8 Patterns)】

#### 46\. PAT\_12\_DIRECT\_SELLING (直銷 / Direct Selling)

* **中文名稱**：直銷商業模式  
* **英文名稱**：Direct Selling  
* **4D 維度**：Who / How (消弭中間商) 56, 105  
* **核心概念**：繞過傳統批發商與代理商，直接向終端消費者展示與銷售產品 56, 105。  
* **代表企業**：Amway, Tupperware, Tesla (直營門市) 56, 105。

#### 47\. PAT\_13\_E\_COMMERCE (電子商務 / E-commerce)

* **中文名稱**：電子商務商業模式  
* **英文名稱**：E-commerce  
* **4D 維度**：Who / How (線上交易) 105, 114  
* **核心概念**：傳統實體門市的交易流程完全透過網際網路進行，打破地域限制並降低營運成本 105, 114。  
* **代表企業**：Amazon, eBay, 淘寶 50, 105。

#### 48\. PAT\_17\_FRANCHISING (特許經營權 / 加盟 / Franchising)

* **中文名稱**：特許經營權模式  
* **英文名稱**：Franchising  
* **4D 維度**：Who / How (品牌授權擴展) 105, 114  
* **核心概念**：授權加盟商使用企業的品牌、營運專長與商業模式，換取加盟金與持續權利金 105, 114。  
* **代表企業**：McDonald's, Subway, 7-Eleven 105, 114。

#### 49\. PAT\_19\_FROM\_PUSH\_TO\_PULL (從推動到拉動 / From Push to Pull)

* **中文名稱**：從推動到拉動模式  
* **英文名稱**：From Push to Pull  
* **4D 維度**：Who / How (需求驅動供應鏈) 105, 114  
* **核心概念**：從傳統根據預測進行生產推動 (Push)，轉變為根據顧客實際即時訂單需求進行快速反應拉動 (Pull) 105, 114。  
* **代表企業**：ZARA (快時尚 SPA), SHEIN 56, 105。

#### 50\. PAT\_20\_GUARANTEED\_AVAILABILITY (保證可用性 / Guaranteed Availability)

* **中文名稱**：保證可用性模式  
* **英文名稱**：Guaranteed Availability  
* **4D 維度**：Who / What (零停機承諾) 105, 114  
* **核心概念**：保證產品或服務的零停機時間與最高可用性，任何中斷由企業承擔賠償 105, 114。  
* **代表企業**：Rolls-Royce (Power by the Hour 航空引擎) 105, 114。

#### 51\. PAT\_37\_PEER\_TO\_PEER (點對點共享 / P2P / Peer to Peer)

* **中文名稱**：P2P模式  
* **英文名稱**：Peer to Peer  
* **4D 維度**：Who / How (去中間化) 52, 106  
* **核心概念**：建構平台讓個人直接與個人交易閒置資產、資金或服務，去中心化中間機構 52, 106。  
* **代表企業**：Airbnb, eBay, Etsy, LendingClub 52, 106。

#### 52\. PAT\_49\_SUPERMARKET (超市模式 / Supermarket)

* **中文名稱**：超市模式  
* **英文名稱**：Supermarket  
* **4D 維度**：Who / What (一次購足) 107, 115  
* **核心概念**：在單一零售場域內提供極其豐富多樣的產品選擇，以低價與便利吸引大眾消費者一次購足 107, 115。  
* **代表企業**：Walmart, 家樂福 107, 115。

#### 53\. PAT\_50\_TARGET\_THE\_POOR (以窮人為目標 / BOP / Target the Poor)

* **中文名稱**：以窮人為目標的商業模式  
* **英文名稱**：Target the Poor  
* **4D 維度**：Who (金字塔底層市場) 107, 115  
* **核心概念**：專注於全球收入金字塔底層 (Bottom of the Pyramid, BOP) 的幾十億人口，提供極低單價、單包裝的負擔得起產品 107, 115。  
* **代表企業**：Grameen Bank (鄉村銀行微型貸款), 聯合利華單包裝洗髮精 107, 115。

#### 54\. PAT\_52\_TWO\_SIDED\_MARKET (雙邊市場 / Two-Sided Market)

* **中文名稱**：雙邊市場模式  
* **英文名稱**：Two-Sided Market  
* **4D 維度**：Who / Why (跨邊網路效應) 49, 107  
* **核心概念**：連接兩個或多個獨立但相互依賴的顧客群體，透過跨邊網路效應 (Network Effects) 創造價值 49, 107。  
* **代表企業**：Uber, Credit Cards (Visa), Airbnb 49, 107。

#### 55\. PAT\_44\_REVERSE\_INNOVATION (逆向創新 / Reverse Innovation)

* **中文名稱**：逆向創新模式  
* **英文名稱**：Reverse Innovation  
* **4D 維度**：Who / What (新興市場倒推開發) 106, 115  
* **核心概念**：首先在新興市場或開發中國家開發低成本、簡易耐用的產品，隨後將該產品反向引入成熟已開發國家市場 106, 115。  
* **代表企業**：GE (可攜式超音波儀器) 106, 115。

## 三、 給開發 Agent 的知識圖譜解析指南 (Developer Implementation Notes)

* **圖資料庫匯入 (Graph DB Import)**：  
* 開發 Agent 可撰寫腳本讀取本 Note，將每個模式轉換為 Neo4j / NetworkX 節點 (Nodes)，並將 magic\_triangle 屬性標記為 Node Labels (:Who, :What, :How, :Why)。  
* **MCP 工具比對邏輯 (Matching Algorithm)**：  
* 當 bm\_pattern\_search 被呼叫時，系統可依據傳入的 decoupling\_stage 或 magic\_triangle 標籤過濾此 55 節點。  
* 當 bm\_pattern\_recombine 被呼叫時，系統可選取一組 How 節點與一組 Why 節點執行強迫組合（例如 PAT\_18\_FREEMIUM \+ PAT\_39\_RAZOR\_AND\_BLADE）。


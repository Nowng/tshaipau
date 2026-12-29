調查完成（唯讀，未改任何檔案）。先注：`spwg status` = IMPLEMENTING、無 blocked、legalNext 僅 VERIFYING；本任務為此階段內的決策評估。另注意任務路徑 `docs/superpowers-sdd-2026-12/` 不存在，設計文件實際在 `docs/superwagui/specs/2026-12-25-v1.1-polish-design.md` 與 `…-v1.2-design.md`（兩份均未提及此兩組 taxonomy，無裁決記錄）。

---

## Item 1 — audit-taxonomy 用語分裂（價值創造/收費/侵蝕 vs cost_type Financial/Time/Effort）

### 事實盤點

| 面向 | 位置與內容 |
|---|---|
| Prompt 三類活動 taxonomy | `src/handlers/prompts.ts:72`（FACILITATOR_SOP 階段三）、`:86`（DISRUPTION_AUDIT_SOP Step 1「三類活動標記」）、`:90`（滲透破口診斷）、`:115`（PIVOT_STRATEGY_SOP Step 3）。（`:67`、`:104` 的「收費」指計價結構，與活動分類無關。）理論源头：`ideas/MCP 專用商業模式理論與核心框架庫….md:70-72`、`ideas/…Agent Skill 3….md:13-15`；另見 `skills/bm-decoupling-stress-test/SKILL.md:28`、使用手冊 `:83,86,162` |
| cost_type enum | `src/schema/bm_schemas.ts:64` `COST_TYPES = ["Financial","Time","Effort"]`（`:63` 註解「Cost types for decoupling analysis」），使用於 `:177`（decouplingAnalysisInput）；源頭釘死於 `ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md:192`（certainty: static + digest） |
| 引擎語意 | `src/engine/recombination.ts:64-75`（DecouplingStep/FrictionPoint 帶 cost_type）、`:396-399` docblock：每 step 計 1 成本單位，cost_type 保留在 friction point 供「downstream qualitative weighting」 |
| 測試釘住情形 | cost_type enum：`tests/schema.test.ts:214,218,222,227,235,245`（Time/Effort/Financial 合法、`Money` 被拒）＋ `tests/recombination.test.ts:111-114,130-131,286-288,336`。Prompt 中文措辭：**無任何測試釘住**（`tests/e2e.test.ts:109`、`tests/prompts_ext.test.ts:67` 只檢查 prompt 名稱） |
| Spec store | `.superwagui/specs/impl/bm-know-teixeira.md` 2026-12-29 semantic-compare note 已記錄：「標題『3 類活動、漏損公式』自 v1.0 起從未入代碼或輸入 schema（COST_TYPES＝Financial/Time/Effort，bm_schemas.ts:64），非回歸；若欲實作屬新需求」；`bm-req-tool-decoupling.md` note：「輸入契約無金額欄位、每 step=1 成本單位，與 v1.0 一致」 |

**關鍵判斷：兩套分類 measuring 不同維度，且無法一一映射**——三類活動描述「活動在 CVC 中的角色」（創造/收費/侵蝕價值），cost_type 描述「該活動向顧客收取的成本種類」（金錢/時間/心力）。價值收費活動可能是 Financial 或 Time；價值侵蝕活動可能是 Time 或 Effort；且引擎要求**每個** step 都帶 cost_type（含創造類活動），故三類分類根本無法用 cost_type 值表達。

### 方案比較

| 作法 | 後果 | 風險 | 工作量 |
|---|---|---|---|
| (a) prompt 措辭向 cost_type 靠攏 | 需改 `prompts.ts:72,86,90,115` ＋ 使用手冊 ＋ SKILL.md；語意扭曲（把「活動角色」換成「成本維度」，丢失 audit 敘事語意）；測試不受影響（無測試釘 prompt 文字） | **高**（偏離理論源文件與用户文件一致性） | 中 |
| (b) cost_type enum 向三類靠攏 | 違反 v1.0 spec 源（static digest 釘住 `ideas/…Spec.md:192`）＝製造 drift；破壞 `tests/schema.test.ts:214-245` 與 `tests/recombination.test.ts` 4 處；破壞既有 client 的 wire contract；波及 `recombination.ts:64-75` 型別與 friction point 語意 | **極高** | 高 |
| (c) 保留兩者＋記錄映射 | spec store 補 review note（bm-know-teixeira.md 或 bm-req-tool-decoupling.md）：兩 taxonomy 維度不同＋映射heuristics（收費→Financial/Time、侵蝕→Time/Effort、創造類仍須填成本維度）；可選 `bm_schemas.ts:63` 加一行註解 | **極低**（純文件；註解需走 pipeline 記錄） | 小 |
| (d) 現狀不动 | 零成本；但 (i) `prompts.ts:86` 教 LLM「三類活動」卻未提工具-required 的 cost_type 欄位，LLM 依 prompt 行事的客戶端可能填錯 enum 吃 -32602；(ii) bm-know-teixeira note「從未入代碼」的表述易被後續 reviewer 誤讀為 drift（實際以 prompt guidance text 實作）；(iii) 每批 semantic-compare 須重新推導同一結論 | 中（慢性困惑與誤判 drift） | 零 |

### 建議決策：**(c)**

兩套用語各自釘在不同且合法的源頭（三類活動＝Teixeira 理論文件的定性 audit 指導；cost_type＝v1.0 spec static digest 釘住的結構化輸入契約），任何一侧「對齊」都是拿語意正確性換表面一致：(a) 會改寫用戶面向 SOP 並偏離理論源，(b) 直接違反 spec 源、破壞六處測試與 wire 相容性，後果不可接受。(c) 以接近零的成本消除真實困惑點——尤其在 prompt 要求標記三類活動、而工具輸入另需 cost_type 且兩者無一一映射之處——同時順帶修正 bm-know-teixeira note 易誤讀的表述（三類活動「以 prompt guidance 實作、非 schema 欄位」是設計而非遺漏）。若 sensei 想進一步降低 prompt 側困惑，可另立一個最小 Follow-up：在 DISRUPTION_AUDIT_SOP 補一句「每項活動於呼叫 bm_decoupling_analysis 時須填 cost_type（Financial/Time/Effort）」——那属于改 prompt 文字，需補 spec note 後才做，不與 (c) 互斥。

---

## Item 2 — M-9b-2：bm_sensitivity_analysis 描述未提 30% launch-cohort 扣款

### 事實盤點

- 描述字串：`src/handlers/tools.ts:586`（registration call `:583-593`，name 在 `:585`）：「…arpu 100、月固定支出 25000、**期初現金 100000**、模擬期間 36 個月…」——未提扣款。
- 引擎事實：`src/engine/monte_carlo.ts:31` `LAUNCH_CASH_RATIO = 0.3`（Task 9b decision B 註解 `:26-30`）；`:255-260` `DEFAULT_BASE`（starting_cash 100_000）；`:292-301` `sampleSimulation` **不傳** `initial_customers`；`runSimulation`（`:142`）在 `:157-159` 算 `seedCustomers = floor(starting_cash×0.3/cac)`、`:161` `cash = starting_cash − seed×cac`。
- 後果量化：t=0 實際可用現金 = 100000 − floor(30000/cac)×cac ∈ **[70000, 70000+cac)**，約比描述声称的少 30%；破產風險百分比（任一月 cash<0）與 tornado（末月現金）全部在此較低基線上計算。
- 不一致對照：同一引擎的 `bm_simulation_run` 描述（`tools.ts:559`）**已明確記載** 30% 扣款（「缺省時按 starting_cash 的 30% 投入 launch cohort…期初現金扣除獲客投入後逐月滾動…insolvent_at_launch 標示期初現金扣除 launch cohort 獲客投入後是否已為負」），`README.md:255-268` 亦解釋；唯 sensitivity 描述漏掉。
- Spec trail：`.superwagui/specs/requirements/bm-req-tool-sensitivity.md` review 2026-12-25「Note M-9b-2: tool description does not yet mention launch-cohort deduction (non-blocking carry-over)」；2026-12-29 semantic-compare note「M-9b-2 carryover…仍準確描述現狀…open by design 非阻塞」。
- 測試驗證：**沒有任何測試斷言描述文字**——`tests/e2e.test.ts:95-105` tools/list 只查名稱與順序；`tests/tools.test.ts`、`tests/server.test.ts` grep "description" 無命中；無工具 metadata snapshot 測試。扣款**行為**已被釘住：`tests/fundraising.test.ts:81-105`（`:97` 註解 floor(100000×0.3/100)×100=30000）、`tests/revenue_streams.test.ts:184`、`tests/simulation.test.ts:331`。`tests/schema.test.ts:522-523` 與 `tests/e2e.test.ts:232` 只釘 trials 上限 100000，與描述無關。

### 方案比較

| 作法 | 後果 | 風險 | 工作量 |
|---|---|---|---|
| (a) 一行描述修正 | 原地改 `tools.ts:586` 字串（行數不變→spec note 引用的 `tools.ts:585` 行號仍有效），例如在「期初現金 100000」後補「（引擎內部先按 30% 投入 launch cohort 獲客並自現金扣除，t=0 實際可用約 70%）」；補一条 review note 至 bm-req-tool-sensitivity.md 關閉 M-9b-2（記 sensei 准） | **極低**：無測試/快照需改；跑一遍測試即可驗證 | 極小（~10 分鐘） |
| (b) 維持 open | 零成本；carry-over 已掛兩個 review cycle（12-25、12-29），此後每批 semantic-compare 都要重推「仍準確描述現狀」；LLM 客戶端系統性高估起始現金、誤讀 insolvency_risk_pct；與 `tools.ts:559` 兄弟工具描述的 inconsistencies 長期存在 | 中（慢性誤導＋review 噪音） | 零 |

### 建議決策：**(a)**

修正本身是單一字串編輯、零測試衝擊，換來的是消除一個真實的解讀陷阱（名義 100k、實際約 70k 起算，直接影響破產風險與 tornado 的解讀）並補齊與 `bm_simulation_run` 描述的一致性；(b) 的「open by design」記錄的是「現狀描述不算錯」，但描述的目的在引導調用方預期，漏掉 30% 扣款對調用方就是誤導，且每輪 review 重推同一結論的成本遠超過這一行字。唯一需要管理的後果是 spec trail 一致性：修正時須在 bm-req-tool-sensitivity.md 補 review note 記錄 close M-9b-2（含 sensei 准依拠），避免 12-29 note 的「仍準確描述現狀」與新描述矛盾。

### 若 Item 2 選 (a)，需更新/驗證的測試檔案

- **無需修改任何測試**（無測試斷言描述文字）。
- 驗證跑：`tests/e2e.test.ts`（tools/list，`:95`）、`tests/tools.test.ts`、`tests/schema.test.ts`（`:522` trials cap，同區但無關）。
- 可選強化（非必須）：新增描述措斷言測試；`README.md:179`（表格列）與 `:249-250`（範例）未引用描述文字，不必改；README 財務段落（`:255-268`）已解釋扣款機制，無缺口。
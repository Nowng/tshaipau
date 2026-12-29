# tshaipau
## 商業模式圖板引導伺服器（MCP Server）

![image caption](image/icon.png)

將 AI 代理升級為「商業模式圖板（Business Model Canvas, BMC）引導師與協同設計教練」的 MCP（Model Context Protocol）伺服器：以《圖解獲利世代》的九宮格圖板為共同語言，結合 Gassmann 商業模式庫與 Teixeira 脫鉤理論，讓 AI 帶領團隊走完「描繪現狀 → 震央發想 → 壓力測試 → 故事驗證」四階段循環。

理論基礎：《Business Model Generation》（Osterwalder & Pigneur）、Gassmann 商業模式導航器、Teixeira 脫鉤理論（Decoupling）。

---

## 目錄

- [專案描述](#專案描述)
- [開發過程與規格同步](#開發過程與規格同步)
- [安裝說明](#安裝說明)
- [安裝故障排除](#安裝故障排除)
- [MCP 工具與技能簡介](#mcp-工具與技能簡介)
- [使用範例](#使用範例)
- [開發](#開發)
- [授權](#授權)

---

## 專案描述

### 開發構想

商業模式工作坊常常失敗——團隊太快愛上第一個點子、忽視顧客價值鏈的漏損破口，或從未將圖板落地到財務現實。tshaipau 將成熟的引導方法學編碼成**具狀態的 MCP 工具**，讓任何支援 MCP 的 AI 代理（Claude、pi 等）主導整個循環：

1. **描繪現狀（Draw）** — 九宮格圖板會話：建立、逐區塊更新（ADD / REPLACE_ALL / REMOVE），並強制執行三條完整性規則（VP-CS 對應律、RS-VP-CH 支持律、Cost-Activity 歸因律）。
2. **震央發想（Ideate）** — 從五種創新震央（資源／主張／顧客／財務／多震央）發想，以 Gassmann 90% 重組法則融合 2–3 個知識庫模式，產出保守／顛覆／輕量三套原型。
3. **壓力測試（Stress-test）** — 紅隊注入 6 種極端情境（價格戰、供應鏈衝擊、流失激增、監管限制、免費替代品、脫鉤破口），並拆解顧客價值鏈（CVC）找出脫鉤破口。
4. **驗證行動（Act）** — 36 個月滾動財務模擬、蒙地卡羅破產風險與龍捲風敏感度分析、圖板反饋閉環診斷，以及最脆弱假設的 MVP 實驗矩陣與故事線腳本。

### 目標

- **具狀態引導（Stateful facilitation）**：伺服器端圖板會話（24 小時 TTL）讓圖板、震央提示與診斷結果跨工具呼叫持續存在。
- **證據接地（Grounded in evidence）**：76 個模式的商業模式知識庫（21 大清單 + 55 Gassmann）、決定性的財務單位經濟規則（LTV/CAC ≥ 3.0、CAC 回本期 < 12 個月、v1.7 起 NRR 健康帶 ≥ 110%），以及含種子（seeded）的蒙地卡羅模擬（結果可重現）。
- **代理就緒技能（Agent-ready skills）**：四支伴隨的 Agent Skills（`skills/`）封裝工作坊 SOP，讓代理知道何時、如何呼叫各工具群。

## 開發過程與規格同步

tshaipau 的開發採用 spec-driven development：每個版本先寫設計文件與實作計畫（`docs/superwagui/` 下的 specs/ 與 plans/），再以 subagent-driven-development 流程逐 task 實作（TDD：先寫失敗測試再實作），每個 task 完成後經獨立 code review 才可 close。

規格與實作的同步靠 superwagui 工具鏈（`spwg` CLI，store 位於 `.superwagui/specs/`）：

- `spwg status`／`spwg advance` 回報管線狀態並執行 gated 階段轉換；
- `spwg scan` 掃描程式碼結構產生 facts；
- `spwg seed` 從 facts 挖掘 EARS 需求文件成 spec node，每個 node 附 source citations（檔案＋行範圍＋digest）；
- `spwg verify` 驗證引用與程式碼一致，並偵測規格與程式碼的漂移（code 改了 spec 沒跟上會被抓出來）；
- 每次功能落地（writeback）把實作結果寫回對應 spec node 並經 `spwg review confirm` 確認，保持 spec 與程式碼同步；
- `spwg coverage` 檢查哪些程式碼結構還沒有 spec 覆蓋。

一句話總結：spec 不是文件點綴，而是可驗證、可漂移偵測的單一事實來源（single source of truth）。

## 安裝說明

### 前置需求

- **Node.js ≥ 20**（於 Node 22 測試通過）與 **npm**
- 一個支援 MCP 伺服器的用戶端（stdio 或 Streamable HTTP transport；Claude Desktop、pi 或其他）
- Docker（僅第二途徑需要）

本套件以 `tshaipau` 為套件名與執行檔名（bin），提供四種安裝途徑：

### 途徑一：npx 直接執行

套件發布到 npm registry 後，無需 clone 或建置，直接用 npx 啟動：

```bash
npx tshaipau
```

註冊到 MCP 用戶端時設定：

```json
{
  "mcpServers": {
    "tshaipau": { "command": "npx", "args": ["tshaipau"] }
  }
}
```

### 途徑二：Docker

```bash
docker build -t tshaipau .
```

註冊到 MCP 用戶端時設定（stdio 傳輸需帶 `-i`）：

```json
{
  "mcpServers": {
    "tshaipau": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "tshaipau"]
    }
  }
}
```

### 途徑三：本機 build（未發布 npm 時的原始途徑）

1. **取得程式碼**

   ```bash
   git clone <this-repo-url>
   cd tshaipau
   ```

2. **安裝依賴並建置**

   ```bash
   npm install
   npm run build        # tsc → dist/
   ```

   一行指令版本：`git clone <this-repo-url> && cd tshaipau && npm install && npm run build`

3. **註冊到 MCP 用戶端**

   在你的 MCP 用戶端設定中加入（stdio 傳輸）：

   ```json
   {
     "mcpServers": {
       "tshaipau": {
         "command": "node",
         "args": ["/absolute/path/to/tshaipau/dist/index.js"]
       }
     }
   }
   ```

   請將路徑換成實際的絕對路徑。

4. **驗證** — 重啟用戶端後，伺服器應暴露 25 個工具、4 個 prompts 與 MCP resources（圖板 SVG／JSON 快照、最新報告）。

   可選的煙霧測試：

   ```bash
   npm start            # 以 stdio 執行 node dist/index.js
   ```

### 途徑四：pi install（pi coding agent，v1.6）

pi 原生安裝 —— 一行指令，無需手動 build：

```bash
pi install git:github.com/Nowng/tshaipau
# 或本地路徑
pi install /absolute/path/to/tshaipau
```

pi 會讀取 repo 根目錄的 `mcp.json`（`pi.mcp` 段）註冊 `tshaipau` MCP server，並透過 `pi.skills` glob 載入 `skills/*/SKILL.md`（4 個技能：bm-canvas-diagnosis、bm-decoupling-stress-test、bm-financial-validation、bm-ideation-recombination）。

實作說明：註冊的 command 指向 committed 零依賴 bundle `bin/tshaipau-mcp.mjs`（esbuild 內聯 MCP SDK／zod，`node20` target）。pi install 只 clone 不等價於 `npm install`，故 bundle 需提交進 repo；KB JSON 資料檔（`src/data/*.json`）不內嵌，由 bundle 執行時自 repo 內解析（第三候選路徑 `../src/data/`）。原始碼变更後需重跑 `npm run bundle` 更新 bundle（packaging 測試會以版號 freshness 抓出過期 bundle）。

### Transport 模式（v1.6）

伺服器預設以 **stdio** transport 啟動（向后兼容，既有用戶端設定不變）。亦可選擇 **Streamable HTTP** transport：

```bash
# CLI flags（優先）
node dist/index.js --transport http --host 127.0.0.1 --port 3000

# 或環境變數（flags 未給時生效）
TSHAIPAU_TRANSPORT=http TSHAIPAU_HOST=0.0.0.0 TSHAIPAU_PORT=8080 node dist/index.js

# 或 committed pi bundle（相同 flags／env，不需 node_modules）
node bin/tshaipau-mcp.mjs --transport http
```

- 每個 `Mcp-Session-Id` 一個獨立 `McpServer` instance（session 生命週期由 SDK 管理，DELETE 終止；用戶端未送 DELETE 即消失時，session 保留至程序結束——無週期性清扫，見 design §A 已知風險）。
- 預設 bind `127.0.0.1:3000`；**HTTP 模式無認證／授權** —— bind 非 loopback 位址時會在 stderr 輸出警告，請置於防火牆／reverse proxy 之後。
- Legacy SSE transport 未實作（MCP spec 已 deprecated）。
- 用戶端連線位址即伺服器 base URL（如 `http://127.0.0.1:3000`；路由依 `Mcp-Session-Id` header，URL 路徑不具意義）。POST initialize 回應後，後續請求須帶該 header。

## 安裝故障排除

| 症狀 | 原因與解法 |
|---|---|
| `npm install` 在 engines / crypto 失敗 | Node 版本太舊。請升級到 ≥ 20（`node --version`）。 |
| `Cannot find module '../dist/index.js'` | 尚未建置。請先執行 `npm run build`。 |
| 用戶端顯示伺服器「failed to start」 | `args` 路徑必須是**絕對路徑**。相對路徑會讓多數 MCP 用戶端啟動失敗。 |
| 工具回傳 `4003 Session_Not_Found`／`Session_Expired`／`Session_No_Canvas` | 會話存於記憶體：代號不存在（伺服器重啟後消失、或打錯）→ `Session_Not_Found`；TTL 24 小時過期 → `Session_Expired`；會話存在但尚未建立圖板 → `Session_No_Canvas`。前兩者請重新呼叫 `bm_canvas_create`；後者先完成圖板建立再重試。 |
| `bm_pattern_search` 回傳 `4002 Pattern_NotFound` | 知識庫共 76 個模式（21 大清單 + 55 Gassmann），無符合結果視為設計上的錯誤。請放寬 `query`，或改用 `source`／`dimension`／`pat_id` 過濾。 |
| `-32602 Invalid params` | 輸入未通過 schema 驗證（例如 `severity` 超出 1–5、重組模式少於 2 個、數值區間無效）。請檢查該工具的參數 schema。 |
| `4001 Canvas_Logic_Conflict` | 該變更會破壞三條完整性規則之一，圖板不會被修改。請調整內容後重試。 |
| `4001 Report_Already_Finalized`／`Report_Not_Generated` | 報告流程衝突（v1.6.1 分流）：已完稿後又呼叫 `bm_report_generate` → `Report_Already_Finalized`；尚未產生報告就呼叫 `bm_report_finalize` → `Report_Not_Generated`。請依序先 generate 再 finalize（重複 finalize 為冪等、安全）。 |

## MCP 工具與技能簡介

### 工具（25）

| 工具 | 分組 | 用途 |
|---|---|---|
| `bm_canvas_create` | Canvas | 建立圖板會話（9 個空區塊），回傳 `session_handle` 與 `canvas_id`。 |
| `bm_canvas_update_block` | Canvas | 區塊內新增／全數取代／移除項目（ADD / REPLACE_ALL / REMOVE），強制執行完整性規則（違規回 4001）。v1.1 起支援批次寫回：傳 `diffs`（1–5 筆）一次寫入多個區塊，具原子性——任一筆失敗即整體回滾。 |
| `bm_canvas_snapshot` | Canvas | v1.2：以命名快照深拷貝整個圖板（同 label 再次快照會覆寫舊快照）；快照存於伺服器記憶體層，**程序重啟即消失**（與 session 同生命週期）。回傳 `snapshot_id` 與各區塊項目數。 |
| `bm_canvas_rollback` | Canvas | v1.2：以命名快照原子還原圖板；快照保留、可重複回滾，還原後再修改圖板不會汙染快照。未知 `snapshot_label` 回 4002；未知 session 回 4003。 |
| `bm_vpc_update_block` | Canvas | v1.8：價值主張畫布（VPC）sibling 畫布——首次成功寫入時 lazy creation（不取代 BMC 九宮格、與 BMC 同 session 生命週期）；區塊內 ADD / REPLACE_ALL / REMOVE，支援批次 `diffs`（1–5 筆，任一筆失敗整批回滾）；`CUSTOMER_JOBS` 項目可選 `job_type`（functional / social / emotional），無跨項 strict 審計。未知 session 回 4003。 |
| `bm_vpc_render` | Canvas | v1.8：將 session 的 VPC 輸出為三欄 SVG（左欄價值地圖：產品／pain relievers／gain creators；中欄顧客側：jobs／pains／gains；右欄顧客區段）並回傳 `block_counts`；session 尚無 VPC 回 4003（cause `Session_No_Vpc`）。 |
| `bm_pattern_search` | Patterns | 跨庫檢索 21 大清單（biglist21）+ Gassmann 55（gassmann55）雙知識庫，可依 query／category／dimension／CVC 階段／pat_id 過濾（source：biglist21 / gassmann55 / all）；無符合結果回 4002。 |
| `bm_pattern_neighbors` | Patterns | 查詢某個 Gassmann PAT id 的圖譜關聯鄰居（COMBINES_WELL_WITH 互補 / OPPOSITE_TO 對立），每筆含 {pat_id, name_zh, concept}；未知 id 回 4002。 |
| `bm_pattern_recombine` | Patterns | 以 Gassmann 90% 重組法則融合 2–3 個基礎模式 → 新混合模型與交叉假說。 |
| `bm_decoupling_analysis` | Patterns | 顧客價值鏈脫鉤分析（Evaluate→Choose→Pay→Use→Dispose 五階段）、成本聚合、摩擦點建議、最大破口階段。 |
| `bm_epicenter_ideation` | Ideation | 從五種震央發想，附知識庫模式引用與全部 9 個區塊的提示。 |
| `bm_scenario_stress_test` | Stress-test | 注入 6 種極端情境之一（severity 1–5）→ 各區塊衝擊與生存建議。 |
| `bm_composite_stress_test` | Stress-test | v1.2：將 2–4 個情境疊加為複合打擊 → 0–100 綜合脆弱度分數與分級（LOW／ELEVATED／HIGH／CRITICAL）；≥2 個情境影響同一財務指標時套用連鎖反應乘數（預設 1.2）。財務基線優先序：顯式 `financial` 參數 → session 模擬快取 → 降級純百分比敘事；基線完整時輸出壓力後現金投影。 |
| `bm_financial_simulator` | Financial | 單位經濟：LTV、LTV/CAC、回本期；判定 HEALTHY / UNHEALTHY / INSUFFICIENT_DATA。v1.7：另輸出 `nrr_pct`（淨收入留存率＝(1 + `monthly_expansion_rate` − `monthly_contraction_rate` − churn)^12 × 100；兩個費率參數可選、預設 0、範圍 0..1）；INSUFFICIENT_DATA 路徑回 `nrr_pct: null`。 |
| `bm_simulation_run` | Financial | 36 個月滾動推演：客群、流失、MRR、現金餘額、首個轉負月份；輸出融資里程碑判讀（`recommended_fundraising_month`、`insolvent_at_launch`）。v1.2 起水位可調：`fundraising_threshold_mode`（預設 `fixed_opex`，與 v1.1 行為一致；`total_outflow` 為當月固定 OPEX＋當月獲客支出）與 `fundraising_warning_months`（預設 3，整數 ≥ 1）；可選 `session_handle` 提供時將參數與結果寫入 session 模擬快取。v1.7：可選 `monthly_expansion_rate` / `monthly_contraction_rate`（0..1，預設 0）——MRR 改為 active(t)×arpu + active(t−1)×arpu×(exp − contr)（下界 0），並輸出 `nrr_pct`（window＝min(12, months)）與 `benchmarks_met.nrr`（≥ 110% 健康，財務機制 §二.4）。 |
| `bm_multi_revenue_simulation` | Financial | v1.2：統一用戶池 × 多條收益流同時模擬（SUBSCRIPTION／ADD_ON／PAY_PER_USE／PLATFORM_TAKE_RATE）；各收益流獨立流失、共享池以平均流失率流失。輸出混合指標（`blended_metrics`）、逐月收益分解（動態 key `revenue_breakdown_month_N`）、首個轉負月份與融資里程碑。成功後將參數與結果寫入 session 模擬快取。 |
| `bm_sensitivity_analysis` | Financial | 無狀態含種子蒙地卡羅模擬：破產風險百分比、P10/P50/P90 現金曲線、龍捲風排序。v1.8：可選 `seed`（整數）與 `base`（基線參數覆蓋）——不給時行為恆等。 |
| `bm_cash_percentiles` | Financial | v1.8：蒙地卡羅現金百分位——pure 顯式參數（無 `session_handle`）；`variable_ranges` 給定區間的參數逐 trial 均匀取樣（`seed` 可重現、`trials` 預設 1000／上限 100000），輸出 `insolvency_risk_pct` 與逐月 `p10`／`p50`／`p90` 現金陣列（長度＝`months`，預設 36）。 |
| `bm_simulation_feedback_loop` | Financial | 診斷 A/B/C → 圖板區塊的具體調整處方（PLG、鎖入機制、外包、前置費用）。 |
| `bm_hypothesis_matrix` | Validation | 從稀薄／空白的區塊提煉最脆弱假設 → MVP 實驗矩陣（Desirability / Viability / Feasibility）。 |
| `bm_storyboard_narrative` | Validation | 圖板 → 故事腳本，支援 Customer_Journey / Investor_Pitch / Internal_Alignment 三種視角。 |
| `bm_pitch_deck_generate` | Validation | v1.2：以 session 圖板產生 10 頁繁體中文募資簡報大綱（問題與機會 → 資金需求）；財務參數優先序：呼叫參數 → session 模擬快取 → 僅百分比降級模板。輸出 `pptx_export_ready_data` 供 agent 端組裝簡報（伺服器端不輸出二進位檔）。 |
| `bm_canvas_render` | Canvas | v1.1：將 session 圖板輸出為九宮格 SVG 字串（依區塊完整度著色、每區塊最多顯示前 6 項、文字均經 XML 跳脫），附各區塊項目數 `block_counts`；未知 session 或尚無圖板回 4003。 |
| `bm_report_generate` | Report | v1.1：將 session 圖板輸出為單一檔案 HTML 報告（內嵌九宮格 SVG、內聯樣式、繁中標籤、A4 友善列印），每次產生版本號加 1；報告完稿後不再生成（回 4001）。 |
| `bm_report_finalize` | Report | v1.1：鎖定已產生的 HTML 報告（記錄 `finalized_at`）；完稿後不可再生成新版本（回 4001），尚未產生報告時完稿亦回 4001。 |

### Prompts（4）

- `bm_workshop_facilitator` — 四階段工作坊主持 SOP（描繪 → 發想 → 壓力測試 → 行動）。
- `bm_disruption_audit` — 紅隊稽核 SOP：CVC 拆解、漏損稽核、What-if 壓力測試。
- `bm_pivot_strategy` — 策略轉型 SOP：震央選擇、對抗性重組產出三套原型、脫鉤稽核。
- `bm_pattern_browse` — Gassmann 55 模式索引表（`PAT_XX | 中文名 | 英文名 | 維度 | 一句概念`），供對話中以 id 引用模式；可選 `dimension` 過濾（Who/What/How/Why）。

### Agent Skills（`skills/`）

四支技能封裝工作坊 SOP，供 AI 代理載入：

| 技能 | 階段 |
|---|---|
| `bm-canvas-diagnosis` | 階段一 — 現狀描繪與診斷 |
| `bm-ideation-recombination` | 階段二 — 震央發想與模式重組 |
| `bm-decoupling-stress-test` | 階段三 — 脫鉤審查與壓力測試 |
| `bm-financial-validation` | 階段四 — 財務模擬與驗證 |

### MCP Resources（v1.2）

除工具外，伺服器原生暴露 MCP resources（`resources/list` + `resources/read`），讓用戶端
直接讀取圖板與報告快照，無須經過工具呼叫：

| URI | 內容 | 讀取回傳 |
|---|---|---|
| `tshaipau://canvas/<handle>/svg` | 會話圖板的九宮格 SVG 快照 | `image/svg+xml` 字串 |
| `tshaipau://canvas/<handle>/json` | 會話圖板的 JSON 快照 | `application/json` 字串 |
| `tshaipau://report/<handle>/latest.html` | 會話最新單頁 HTML 報告（僅在已產生報告時列出） | `text/html` 字串 |

清單只列活動（未過期）session：圖板 SVG／JSON 一定出現；報告 URI 僅在該 session 已有
報告時才出現（不列死連結）。未知 URI、未知 handle、尚無圖板或尚無報告時，伺服器映射
到 MCP 標準錯誤路徑（InvalidParams）——沿用 SDK 既有的「資源不存在」慣例，不引入新錯誤碼。

## 使用範例

### 1. 工作坊啟動

> 「請為我們的 EV 充電新創主持一場商業模式工作坊。」

代理載入主持人 SOP、建立圖板會話，並以蘇格拉底式提問逐區塊填寫九宮格。

### 2. 紅隊稽核

> 「壓力測試這張圖板：龍頭發動價格戰，且流失率翻倍。」

```jsonc
// 代理呼叫
{ "tool": "bm_scenario_stress_test",
  "args": { "session_handle": "…", "scenario_type": "COMPETITOR_PRICE_WAR", "severity": 4 } }
{ "tool": "bm_scenario_stress_test",
  "args": { "session_handle": "…", "scenario_type": "CUSTOMER_CHURN_SPIKE", "severity": 5 } }
```

代理回報各區塊受擊情況並提出圖板修正建議。

### 3. 財務落地驗證

```jsonc
{ "tool": "bm_simulation_run",
  "args": { "cac": 120, "arpu": 30, "monthly_churn_rate": 0.05,
            "fixed_opex_monthly": 25000, "starting_cash": 100000 } }
{ "tool": "bm_sensitivity_analysis",
  "args": { "variable_ranges": { "cac": [80, 200], "churn": [0.03, 0.09] }, "trials": 1000 } }
{ "tool": "bm_simulation_feedback_loop",
  "args": { "session_handle": "…",
            "results": { "payback_months": 9, "monthly_churn_rate": 0.05, "runway_months": 14 } } }
```

單位經濟不健康時，反饋閉環會開出圖板處方；假設矩陣則將最脆弱假設轉成 MVP 實驗計畫。

`bm_simulation_run` 的融資里程碑判讀（v1.2 起水位可調）：預警水位＝`fundraising_warning_months`（預設 3）
× 水位基準；水位基準由 `fundraising_threshold_mode` 決定——`fixed_opex`（預設，＝當月固定 OPEX，
與 v1.1 行為一致）或 `total_outflow`（＝當月固定 OPEX＋當月獲客支出 `new_customers × cac`；
launch cohort 期初扣款不進基準）。`recommended_fundraising_month`
為現金餘額首次低於水位的月份（1-based，未觸發則為 `null`）；`insolvent_at_launch` 標示期初現金
扣除 launch cohort 獲客投入後是否已為負。注意：**掃描自第 1 個月末起算**——t=0（期初扣除獲客
投入後）已低於水位但 ≥ 0 的會話不算觸發（t=0 當月不在掃描範圍內）；若其後現金回升至
水位之上，`recommended_fundraising_month` 可能為 `null`。v1.2 起可選傳 `session_handle`：
提供時成功執行後將本次參數與結果快取至該 session（供 `bm_composite_stress_test`、
`bm_multi_revenue_simulation`、`bm_pitch_deck_generate` 讀取）並刷新活躍時間；未提供時
完全無狀態、不觸碰任何 session。

### 4. 圖板視覺化與報告出稿

> 「把這張圖板渲染成 SVG，並產出可交付的 HTML 報告完稿。」

```jsonc
// 1) 九宮格 SVG 渲染（內嵌於對話或報告前先預覽）
{ "tool": "bm_canvas_render", "args": { "session_handle": "…" } }
// → { status, svg, block_counts }

// 2) 產生單一檔案 HTML 報告（內嵌 SVG、內聯樣式、繁中標籤、A4 友善列印）
{ "tool": "bm_report_generate", "args": { "session_handle": "…" } }
// → { status, version, generated_at, html }；每次產生版本號加 1

// 3) 完稿鎖定（完稿後不再生成新版本，回傳 4001）
{ "tool": "bm_report_finalize", "args": { "session_handle": "…" } }
// → { status, version, finalized_at }
```

注意：`bm_report_finalize` 自 v1.6.1 起具**冪等保護**——對已完稿的報告再次呼叫會直接回傳
原 `finalized_at`（不 re-stamp），並附 `already_finalized: true`；重複呼叫安全。完稿後呼叫
`bm_report_generate` 會回傳 4001 `Report_Already_Finalized`。

### 5. 模式巡覽 → 重組 → 一鍵寫回

> 「巡覽 What 維度的模式，挑兩個有圖譜關聯邊的重組，並把結果寫回圖板。」

```jsonc
// 1) 載入巡覽 prompt 取得 PAT 索引（可帶 dimension 過濾 Who/What/How/Why）
{ "prompt": "bm_pattern_browse", "arguments": { "dimension": "What" } }

// 2) 用 neighbors 挑有圖譜關聯邊（COMBINES_WELL_WITH / OPPOSITE_TO）的模式對，再重組
{ "tool": "bm_pattern_neighbors", "args": { "pat_id": "PAT_01" } }
{ "tool": "bm_pattern_recombine",
  "args": { "session_handle": "…", "base_pattern_ids": ["PAT_01", "PAT_31"],
            "innovation_goal": "把低價附加銷售翻轉為訂閱制" } }

// 3) 將回傳的 proposed_canvas_diffs 直傳 diffs 批次寫回（一次寫入多個區塊，原子性：
//    任一筆失敗即整體回滾，圖板維持批次前狀態）
{ "tool": "bm_canvas_update_block",
  "args": { "session_handle": "…",
            "diffs": [
              { "block_name": "VALUE_PROPOSITION", "action": "ADD", "items": [{ "text": "…" }] },
              { "block_name": "REVENUE_STREAMS", "action": "ADD", "items": [{ "text": "…" }] }
            ] } }
```

`bm_pattern_recombine` 的 `base_pattern_ids` 可混用 PAT id 與 21 大清單模式名稱；回傳的
`proposed_canvas_diffs` 每項都已塑形為 `bm_canvas_update_block` 的 `diffs` 元素（`block_name` +
`action` + `items`），可整個陣列直傳批次寫回，無須轉接。`diffs`（1–5 筆）與單筆模式的
`block_name`/`action`/`items` 二選一，不可同時提供。

### 6. 命名快照與回滾（v1.2）

> 「大改圖板前先留一個存檔，改壞了再還原。」

```jsonc
// 1) 命名快照（深拷貝整個圖板；同 label 再次快照會覆寫舊快照）
{ "tool": "bm_canvas_snapshot",
  "args": { "session_handle": "…", "snapshot_label": "pre-pivot",
            "description": "轉型前的最後版本" } }
// → { status: "SNAPSHOT_CREATED", snapshot_id, snapshot_label, created_at, block_item_counts }

// 2) 大改圖板後反悔——以命名快照原子還原（快照保留，可重複回滾）
{ "tool": "bm_canvas_rollback",
  "args": { "session_handle": "…", "snapshot_label": "pre-pivot" } }
// → { status: "CANVAS_RESTORED", restored_snapshot_label, restored_at }
```

注意：快照與 session 同存於伺服器記憶體層（TTL 24 小時），**程序重啟即消失**；需要長期
留存請改用 `bm_report_generate` 產出 HTML 報告。未知 `snapshot_label` 回 4002；未知 session
回 4003。

### 7. 複合壓力測試（v1.2）

> 「同時發生價格戰與監管限制，這張圖板撐得住嗎？」

```jsonc
{
  "tool": "bm_composite_stress_test",
  "args": {
    "session_handle": "…",
    "scenarios": [
      { "scenario_type": "COMPETITOR_PRICE_WAR", "severity": 4 },
      { "scenario_type": "REGULATORY_RESTRICTION", "severity": 3 }
    ],
    "financial": { "starting_cash": 500000, "fixed_opex_monthly": 80000,
                   "cac": 120, "arpu": 30 }
  }
}
```

回傳 `composite_vulnerability_score`（0–100）與分級（LOW／ELEVATED／HIGH／CRITICAL）、
`combined_impact_summary`（≥2 個情境影響同一財務指標時套用連鎖反應乘數，預設 1.2）、
`impacted_blocks` 與 `recommendations`。未傳 `financial` 時先讀 session 的模擬快取（由
`bm_simulation_run` 或 `bm_multi_revenue_simulation` 寫入）；兩者皆無時降級為純百分比影響
敘事並提示先執行模擬。基線完整時額外輸出 `stressed_projection`（壓力後現金軌跡、
`first_negative_month`、`recommended_fundraising_month`）。未知 session 回 4003。

### 8. 多收益流模擬（v1.2）

> 「訂閱制之外我們也想試成交抽成與加購銷售，一條用戶池養多條收益流會怎麼樣？」

```jsonc
{
  "tool": "bm_multi_revenue_simulation",
  "args": {
    "session_handle": "…",
    "starting_cash": 1000000,
    "fixed_opex_monthly": 250000,
    "shared_cac": 150,
    "months": 24,
    "revenue_streams": [
      { "name": "訂閱", "stream_type": "SUBSCRIPTION", "arpu": 30, "monthly_churn_rate": 0.05 },
      { "name": "成交抽成", "stream_type": "PLATFORM_TAKE_RATE",
        "gmv_per_user_monthly": 200, "take_rate": 0.1, "monthly_churn_rate": 0.06 },
      { "name": "加購", "stream_type": "ADD_ON", "arpu": 12 }
    ]
  }
}
```

統一用戶池：launch cohort＝`floor(starting_cash × 30% ÷ shared_cac)`（未傳 `shared_cac` 則為
免費成長模式）；每月新客＝`floor(共享池規模 ÷ 12)`。SUBSCRIPTION／ADD_ON／PAY_PER_USE 以
`arpu × 付費基數`計費，PLATFORM_TAKE_RATE 以 `gmv_per_user_monthly × take_rate × 付費基數`
計費（此形態必須同時提供 `gmv_per_user_monthly` 與 `take_rate`，缺 → -32602）；各收益流
按自身流失率獨立流失其付費基數，共享池以各流平均流失率流失。輸出 `blended_metrics`
（混合 ARPU／LTV／LTV-CAC 比、逐月 GMV）、`revenue_breakdown_month_N`（動態 key，N＝實際
月數；另附固定別名 `revenue_breakdown_final_month`）、`first_negative_month` 與
`recommended_fundraising_month`（水位沿用預設 3 × `fixed_opex_monthly`）。成功後參數與結果
寫入 session 模擬快取；未知或過期 session 回 4003。

### 9. 募資簡報大綱（v1.2）

> 「把這張圖板變成 10 頁 Seed 輪募資簡報大綱。」

```jsonc
{
  "tool": "bm_pitch_deck_generate",
  "args": {
    "session_handle": "…",
    "target_audience": "VC_SEED",
    "ask_amount": 15000000,
    "use_of_funds_breakdown": { "product": 0.4, "marketing": 0.35, "operations": 0.25 }
  }
}
```

回傳 `presentation_title`、10 頁 `slides`（問題與機會、解決方案、市場機會、商業模式、
單位經濟、財務預測、市場證據、競爭格局、團隊、資金需求；每頁含 `key_bullets`、
`source_canvas_blocks`、`speaker_notes`，第 4 頁商業模式附 `financial_evidence`）與
`pptx_export_ready_data`（`recommended_template: zh-tw-pitch-standard`、`total_slides`）；
伺服器端不輸出二進位檔，pptx 由 agent 端技能（如 `bm-financial-validation`）依
export-ready 資料生成。財務參數優先序（Q1 核定）：呼叫參數（`ask_amount`、
`use_of_funds_breakdown`，數值 ≤ 1 視為百分比佔比、> 1 視為 NT$ 金額）→ session 模擬快取
→ 僅百分比降級模板（附提示：建議先呼叫 `bm_simulation_run`）。`target_audience` 支援
VC_SEED／VC_SERIES_A／ANGEL_INVESTOR／CORPORATE_BOARD，非法值回 -32602。未知、過期
或尚無圖板的 session 回 4003。

## 開發

```bash
npm install
npm run build   # tsc → dist/
npm test        # vitest，共 453 支測試
npm start       # 以 stdio 執行伺服器
npm run bundle  # 重建 bin/tshaipau-mcp.mjs（pi install 途徑用；原始碼变更後必跑）
```

架構：`src/server.ts`（MCP 接線）· `src/handlers/`（工具、prompts 與 MCP resources）·
`src/engine/`（圖板、快照、SVG 渲染、模式庫、重組、壓力測試、複合壓力測試、模擬器、
多收益流、蒙地卡羅、簡報、HTML 報告、假設、會話）·
`src/schema/`（zod schemas）· `tests/`（vitest）。

## 授權

[MIT](LICENSE) © 2026 Nowng
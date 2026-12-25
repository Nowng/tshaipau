# tshaipau — 商業模式圖板引導伺服器（MCP Server）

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
- **證據接地（Grounded in evidence）**：76 個模式的商業模式知識庫（21 大清單 + 55 Gassmann）、決定性的財務單位經濟規則（LTV/CAC ≥ 3.0、CAC 回本期 < 12 個月），以及含種子（seeded）的蒙地卡羅模擬（結果可重現）。
- **代理就緒技能（Agent-ready skills）**：四支伴隨的 Agent Skills（`skills/`）封裝工作坊 SOP，讓代理知道何時、如何呼叫各工具群。

## 開發過程與規格同步

tshaipau 的開發採用 spec-driven development：每個版本先寫設計文件與實作計畫（`docs/superpowers/` 下的 specs/ 與 plans/），再以 subagent-driven-development 流程逐 task 實作（TDD：先寫失敗測試再實作），每個 task 完成後經獨立 code review 才可 close。

規格與實作的同步靠 wagui 工具鏈：

- `wg_scan` 掃描程式碼結構產生 facts；
- 從 facts 挖掘 EARS 需求文件成 spec node，每個 node 附 source citations（檔案＋行範圍＋digest）；
- `wg_verify_citations` 驗證引用與程式碼一致；`wg_check_drift` 偵測規格與程式碼的漂移（code 改了 spec 沒跟上會被抓出來）；
- 每次功能落地（writeback）把實作結果寫回對應 spec node 並 confirm，保持 spec 與程式碼同步；
- `wg_coverage` 檢查哪些程式碼結構還沒有 spec 覆蓋。

一句話總結：spec 不是文件點綴，而是可驗證、可漂移偵測的單一事實來源（single source of truth）。

## 安裝說明

### 前置需求

- **Node.js ≥ 20**（於 Node 22 測試通過）與 **npm**
- 一個支援 MCP stdio 伺服器（stdio transport）的用戶端（Claude Desktop、pi 或其他）
- Docker（僅第三途徑需要）

本套件以 `tshaipau` 為套件名與執行檔名（bin），提供三種安裝途徑：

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

4. **驗證** — 重啟用戶端後，伺服器應暴露 17 個工具與 4 個 prompts。

   可選的煙霧測試：

   ```bash
   npm start            # 以 stdio 執行 node dist/index.js
   ```

## 安裝故障排除

| 症狀 | 原因與解法 |
|---|---|
| `npm install` 在 engines / crypto 失敗 | Node 版本太舊。請升級到 ≥ 20（`node --version`）。 |
| `Cannot find module '../dist/index.js'` | 尚未建置。請先執行 `npm run build`。 |
| 用戶端顯示伺服器「failed to start」 | `args` 路徑必須是**絕對路徑**。相對路徑會讓多數 MCP 用戶端啟動失敗。 |
| 工具回傳 `4003 Session_Expired` | 圖板會話存於記憶體且 TTL 為 24 小時，伺服器重啟後即消失。請重新呼叫 `bm_canvas_create`。 |
| `bm_pattern_search` 回傳 `4002 Pattern_NotFound` | 知識庫共 76 個模式（21 大清單 + 55 Gassmann），無符合結果視為設計上的錯誤。請放寬 `query`，或改用 `source`／`dimension`／`pat_id` 過濾。 |
| `-32602 Invalid params` | 輸入未通過 schema 驗證（例如 `severity` 超出 1–5、重組模式少於 2 個、數值區間無效）。請檢查該工具的參數 schema。 |
| `4001 Canvas_Logic_Conflict` | 該變更會破壞三條完整性規則之一，圖板不會被修改。請調整內容後重試。 |

## MCP 工具與技能簡介

### 工具（17）

| 工具 | 分組 | 用途 |
|---|---|---|
| `bm_canvas_create` | Canvas | 建立圖板會話（9 個空區塊），回傳 `session_handle` 與 `canvas_id`。 |
| `bm_canvas_update_block` | Canvas | 區塊內新增／全數取代／移除項目（ADD / REPLACE_ALL / REMOVE），強制執行完整性規則（違規回 4001）。v1.1 起支援批次寫回：傳 `diffs`（1–5 筆）一次寫入多個區塊，具原子性——任一筆失敗即整體回滾。 |
| `bm_pattern_search` | Patterns | 跨庫檢索 21 大清單（biglist21）+ Gassmann 55（gassmann55）雙知識庫，可依 query／category／dimension／CVC 階段／pat_id 過濾（source：biglist21 / gassmann55 / all）；無符合結果回 4002。 |
| `bm_pattern_neighbors` | Patterns | 查詢某個 Gassmann PAT id 的圖譜關聯鄰居（COMBINES_WELL_WITH 互補 / OPPOSITE_TO 對立），每筆含 {pat_id, name_zh, concept}；未知 id 回 4002。 |
| `bm_pattern_recombine` | Patterns | 以 Gassmann 90% 重組法則融合 2–3 個基礎模式 → 新混合模型與交叉假說。 |
| `bm_decoupling_analysis` | Patterns | 顧客價值鏈脫鉤分析（Evaluate→Choose→Pay→Use→Dispose 五階段）、成本聚合、摩擦點建議、最大破口階段。 |
| `bm_epicenter_ideation` | Ideation | 從五種震央發想，附知識庫模式引用與全部 9 個區塊的提示。 |
| `bm_scenario_stress_test` | Stress-test | 注入 6 種極端情境之一（severity 1–5）→ 各區塊衝擊與生存建議。 |
| `bm_financial_simulator` | Financial | 單位經濟：LTV、LTV/CAC、回本期；判定 HEALTHY / UNHEALTHY / INSUFFICIENT_DATA。 |
| `bm_simulation_run` | Financial | 無狀態 36 個月滾動推演：客群、流失、MRR、現金餘額、首個轉負月份；v1.1 另輸出融資里程碑判讀（`recommended_fundraising_month`、`insolvent_at_launch`，水位＝3 個月固定 OPEX）。 |
| `bm_sensitivity_analysis` | Financial | 無狀態含種子蒙地卡羅模擬：破產風險百分比、P10/P50/P90 現金曲線、龍捲風排序。 |
| `bm_simulation_feedback_loop` | Financial | 診斷 A/B/C → 圖板區塊的具體調整處方（PLG、鎖入機制、外包、前置費用）。 |
| `bm_hypothesis_matrix` | Validation | 從稀薄／空白的區塊提煉最脆弱假設 → MVP 實驗矩陣（Desirability / Viability / Feasibility）。 |
| `bm_storyboard_narrative` | Validation | 圖板 → 故事腳本，支援 Customer_Journey / Investor_Pitch / Internal_Alignment 三種視角。 |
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

`bm_simulation_run` 的融資里程碑判讀：融資水位＝3 個月固定 OPEX；`recommended_fundraising_month`
為現金餘額首次低於水位的月份（1-based，未觸發則為 `null`）；`insolvent_at_launch` 標示期初現金
扣除 launch cohort 獲客投入後是否已為負。注意：**掃描自第 1 個月末起算**——t=0（期初扣除獲客
投入後）已低於水位但 ≥ 0 的會話不算觸發（t=0 當月不在掃描範圍內）；若其後現金回升至
水位之上，`recommended_fundraising_month` 可能為 `null`。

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

注意：`bm_report_finalize` 的鎖定**未做冪等保護**——對已完稿的報告再次呼叫會重新標記
`finalized_at`（re-stamp，時間戳更新為當次呼叫時間）；請只在確定完稿時呼叫一次。完稿後呼叫
`bm_report_generate` 會回傳 4001。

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

## 開發

```bash
npm install
npm run build   # tsc → dist/
npm test        # vitest，共 350 支測試
npm start       # 以 stdio 執行伺服器
```

架構：`src/server.ts`（MCP 接線）· `src/handlers/`（工具與 prompts）·
`src/engine/`（圖板、SVG 渲染、模式庫、重組、壓力測試、模擬器、蒙地卡羅、HTML 報告、假設、會話）·
`src/schema/`（zod schemas）· `tests/`（vitest）。

## 授權

[MIT](LICENSE) © 2026 Nowng
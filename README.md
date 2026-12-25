# tshaipau — Business Model Canvas Orchestrator (MCP Server)

An MCP (Model Context Protocol) server that turns an AI agent into a **Business Model Canvas workshop facilitator**, quantitative simulator, and red-team auditor — based on *Business Model Generation* (Osterwalder & Pigneur), Gassmann's business-model pattern navigator, and Teixeira's Decoupling theory.

將 AI 代理升級為「商業模式引導師（Facilitator）與協同設計教練」的 MCP 伺服器：以《圖解獲利世代》的九宮格圖板（BMC）為共同語言，結合 Gassmann 商業模式庫與 Teixeira 脫鉤理論，讓 AI 帶領團隊走完「描繪現狀 → 震央發想 → 壓力測試 → 故事驗證」四階段循環。

---

## Table of Contents 目錄

- [Project Description 專案描述](#project-description-專案描述)
- [Installation 安裝說明](#installation-安裝說明)
- [Installation Troubleshooting 安裝故障排除](#installation-troubleshooting-安裝故障排除)
- [MCP Tools & Skills 工具與技能簡介](#mcp-tools--skills-工具與技能簡介)
- [Usage Examples 使用範例](#usage-examples-使用範例)
- [Development 開發](#development-開發)
- [License 授權](#license-授權)

---

## Project Description 專案描述

### Vision 開發構想

Business-model workshops fail when the team settles for the first idea, ignores
value-chain leakage, or never grounds the canvas in financial reality. tshaipau
encodes a proven workshop methodology as **stateful MCP tools** so any MCP-capable
AI agent (Claude, pi, etc.) can drive the whole loop:

商業模式工作坊常常失敗——團隊太快愛上第一個點子、忽視顧客價值鏈的漏損破口，
或從未將圖板落地到財務現實。tshaipau 將成熟的引導方法學encode 成**具狀態的
MCP 工具**，讓任何支援 MCP 的 AI 代理（Claude、pi 等）主導整個循環：

1. **Draw 描繪現狀** — 九宮格圖板會話：建立、逐Block 更新（ADD / REPLACE_ALL / REMOVE），
   並強制執行三條完整性規則（VP-CS 對應律、RS-VP-CH 支持律、Cost-Activity 歸因律）。
2. **Ideate 震央發想** — 從五種創新震央（資源/主張/顧客/財務/多震央）發想，
   以 Gassmann 90% 重組法則融合 2–3 個知識庫模式，產出保守/顛覆/輕量三套原型。
3. **Stress-test 壓力測試** — 紅隊注入 6 種極端情境（價格戰、供應鏈衝擊、流失激增、
   監管限制、免費替代品、脫鉤破口），並拆解顧客價值鏈（CVC）找出脫鉤破口。
4. **Act 驗證行動** — 36 個月滾動財務模擬、蒙地卡羅破產風險與龍捲風敏感度分析、
   圖板反饋閉環診斷，以及最脆弱假設的 MVP 實驗矩陣與故事線腳本。

### Goals 目標

- **Stateful facilitation** 具狀態引導：server-side canvas sessions (24h TTL) keep
  the canvas, epicenter hints, and diagnostics across tool calls.
- **Grounded in evidence** 證據 grounding：a business-model knowledge base of
  76 patterns (21-pattern biglist + 55-pattern Gassmann), deterministic financial
  unit-economics rules (LTV/CAC ≥ 3.0, CAC payback < 12 months), and seeded
  Monte Carlo simulation (reproducible results).
- **Agent-ready skills**：four companion Agent Skills (`skills/`) package the
  workshop SOPs so agents know *when* and *how* to call each tool group.

## Installation 安裝說明

### Prerequisites 前置需求

- **Node.js ≥ 20** (tested on Node 22) 與 **npm**
- 一個支援 MCP stdio server 的用戶端（Claude Desktop、pi、其他）

### Automatic install 自動安裝

One command clones, installs, and builds:

一行指令完成 clone、安裝與建置：

```bash
git clone <this-repo-url> && cd tshaipau && npm install && npm run build
```

Then register the server with your MCP client (see manual step 3 below).
接著將伺服器註冊到你的 MCP 用戶端（見下方手動安裝第 3 步）。

### Manual install 手動安裝

1. **Get the code 取得程式碼**

   ```bash
   git clone <this-repo-url>
   cd tshaipau
   ```

2. **Install dependencies & build 安裝依賴並建置**

   ```bash
   npm install
   npm run build        # tsc → dist/
   ```

3. **Register with your MCP client 註冊到 MCP 用戶端**

   Add to your client's MCP server configuration (stdio transport):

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

   Replace `/absolute/path/to/tshaipau` with the real absolute path.
   請將路徑換成實際的絕對路徑。

4. **Verify 驗證** — restart the client; the server should expose 14 tools and
   4 prompts. 重啟用戶端後，伺服器應暴露 14 個工具與 4 個 prompts。

   Optional smoke test (optional 煙霧測試):

   ```bash
   npm start            # runs node dist/index.js over stdio
   ```

## Installation Troubleshooting 安裝故障排除

| Symptom 症狀 | Cause & Fix 原因與解法 |
|---|---|
| `npm install` fails on engines / crypto | Node too old. Use Node ≥ 20 (`node --version`). Node 太舊，請升級到 ≥ 20。 |
| `Cannot find module '../dist/index.js'` | You did not build. Run `npm run build` first. 尚未建置，請先執行 `npm run build`。 |
| Client shows server "failed to start" | The `args` path must be **absolute**. Relative paths break most MCP clients. `args` 必須是絕對路徑。 |
| Tools return `4003 Session_Expired` | Canvas sessions live 24h and are in-memory; a server restart drops them. Call `bm_canvas_create` again. 圖板會話存於記憶體且 TTL 24 小時，伺服器重啟後需重新建立。 |
| `4002 Pattern_NotFound` on `bm_pattern_search` | The knowledge base has 76 patterns (21 biglist + 55 Gassmann); an unmatched filter is an error by design. Loosen `query` or use the `source`/`dimension`/`pat_id` filters. 知識庫共 76 個模式（21 大清單 + 55 Gassmann），無符合結果視為錯誤，請放寬 `query` 或改用 `source`/`dimension`/`pat_id` 過濾。 |
| `-32602 Invalid params` | Input validation failed (e.g., `severity` outside 1–5, recombination with fewer than 2 patterns, invalid ranges). Check the tool's schema. 輸入未通過 schema 驗證，請檢查參數範圍。 |
| `4001 Canvas_Logic_Conflict` | A `bm_canvas_update_block` change would break one of the three integrity rules; the canvas is left unmodified. Adjust the change. 該變更會破壞三條完整性規則之一，圖板不會被修改，請調整內容。 |

## MCP Tools & Skills 工具與技能簡介

### Tools 工具（14）

| Tool | Group | Purpose 用途 |
|---|---|---|
| `bm_canvas_create` | Canvas | Create a canvas session (9 empty blocks); returns `session_handle` + `canvas_id`. 建立圖板會話。 |
| `bm_canvas_update_block` | Canvas | ADD / REPLACE_ALL / REMOVE items in a block, with integrity-rule enforcement (4001). 更新區塊並強制完整性規則。 |
| `bm_pattern_search` | Patterns | Cross-library search over the 21-pattern biglist21 + Gassmann-55 KBs by query / category / dimension / CVC stage / pat_id (source: biglist21 / gassmann55 / all); miss = 4002. 跨庫檢索模式知識庫。 |
| `bm_pattern_neighbors` | Patterns | Graph-edge neighbors (COMBINES_WELL_WITH / OPPOSITE_TO) of a Gassmann PAT id, each {pat_id, name_zh, concept}; unknown id = 4002. 查詢模式的圖譜關聯 neighbors。 |
| `bm_pattern_recombine` | Patterns | Gassmann 90% recombination of 2–3 base patterns → new hybrid + cross hypotheses. 模式強制重組。 |
| `bm_decoupling_analysis` | Patterns | Map the customer value chain (Evaluate→Choose→Pay→Use→Dispose), cost aggregation, friction-point suggestions, biggest-gap stage. 顧客價值鏈脫鉤分析。 |
| `bm_epicenter_ideation` | Ideation | Ideation from 5 epicenters with KB pattern refs and hints for all 9 blocks. 震央發想。 |
| `bm_scenario_stress_test` | Stress-test | Inject one of 6 extreme scenarios (severity 1–5) → block shocks + survival advice. 極端情境壓力測試。 |
| `bm_financial_simulator` | Financial | Unit economics: LTV, LTV/CAC, payback; HEALTHY / UNHEALTHY / INSUFFICIENT_DATA. 單位經濟模擬。 |
| `bm_simulation_run` | Financial | Stateless 36-month rolling projection: cohorts, churn, MRR, cash, first-negative month. 36 個月滾動財務模擬。 |
| `bm_sensitivity_analysis` | Financial | Stateless seeded Monte Carlo: insolvency risk %, P10/P50/P90 cash curves, tornado ranking. 蒙地卡羅敏感度分析。 |
| `bm_simulation_feedback_loop` | Financial | Diagnoses A/B/C → concrete canvas-block adjustments (PLG, lock-in, outsourcing, upfront fees). 模擬結果回圖板診斷。 |
| `bm_hypothesis_matrix` | Validation | Riskiest assumptions from thin/empty blocks → MVP experiments (Desirability / Viability / Feasibility). 最脆弱假設與 MVP 實驗矩陣。 |
| `bm_storyboard_narrative` | Validation | Canvas → story beats from Customer_Journey / Investor_Pitch / Internal_Alignment perspectives. 故事線腳本。 |

### Prompts（4）

- `bm_workshop_facilitator` — full 4-stage workshop SOP (Draw → Ideate → Stress → Act). 四階段工作坊主持 SOP。
- `bm_disruption_audit` — red-team SOP: CVC breakdown, leakage audit, What-if stress tests. 紅隊稽核 SOP。
- `bm_pivot_strategy` — pivot SOP: epicenter choice, adversarial recombination into 3 prototypes, decoupling audit. 策略轉型 SOP。
- `bm_pattern_browse` — Gassmann 55 pattern index table (`PAT_XX | 中文名 | 英文名 | 維度 | 一句概念`) for citing patterns by id; optional `dimension` filter (Who/What/How/Why). 模式索引巡覽，可用 dimension 篩選。

### Agent Skills（`skills/`）

Four skills package the workshop SOPs for agents:

四支技能封裝工作坊 SOP，供 AI 代理載入：

| Skill | Stage 階段 |
|---|---|
| `bm-canvas-diagnosis` | Stage 1 — canvas mapping & current-state diagnosis 現狀描繪與診斷 |
| `bm-ideation-recombination` | Stage 2 — epicenter ideation & pattern recombination 震央發想與重組 |
| `bm-decoupling-stress-test` | Stage 3 — CVC decoupling audit & extreme scenarios 脫鉤審查與壓力測試 |
| `bm-financial-validation` | Stage 4 — simulation, sensitivity, feedback loop, MVP experiments 財務模擬與驗證 |

## Usage Examples 使用範例

### 1. Workshop kickoff 工作坊啟動

> "Facilitate a business-model workshop for our EV-charging startup."
> 「請為我們的 EV 充電新創主持一場商業模式工作坊。」

The agent calls `bm_workshop_facilitator`, then `bm_canvas_create`, and fills the
nine blocks block-by-block with Socratic follow-up questions.
代理載入主持人 SOP、建立圖板會話，並以蘇格拉底式提問逐 Block 填寫。

### 2. Red-team audit 紅隊稽核

> "Stress-test the canvas: a price war starts and churn doubles."
> 「壓力測試這張圖板：龍頭發動價格戰，且流失率翻倍。」

```jsonc
// agent call
{ "tool": "bm_scenario_stress_test",
  "args": { "session_handle": "…", "scenario_type": "COMPETITOR_PRICE_WAR", "severity": 4 } }
{ "tool": "bm_scenario_stress_test",
  "args": { "session_handle": "…", "scenario_type": "CUSTOMER_CHURN_SPIKE", "severity": 5 } }
```

The agent reports which blocks absorb the shocks and proposes canvas revisions.
代理回報各 Block 受擊情況並提出圖板修正建議。

### 3. Ground the model in numbers 財務落地驗證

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

Healthy unit economics? If not, the feedback loop prescribes concrete block
changes, and `bm_hypothesis_matrix` turns the riskiest assumptions into MVP
experiments. 單位經濟不健康時，反饋閉環開出圖板處方，假設矩陣產出 MVP 實驗計畫。

### 4. Pattern browse → recombine → one-key write-back 模式巡覽 → 重組 → 一鍵寫回

> "Browse the What-dimension patterns, recombine two edge-linked ones, and write the result back to the canvas."
> 「巡覽 What 維度的模式，挑兩個有圖譜關聯邊的重組，並把結果寫回圖板。」

```jsonc
// 1) 載入巡覽 prompt 取得 PAT 索引（可帶 dimension 篩選 Who/What/How/Why）
{ "prompt": "bm_pattern_browse", "arguments": { "dimension": "What" } }

// 2) 用 neighbors 挑有圖譜關聯邊（COMBINES_WELL_WITH / OPPOSITE_TO）的模式對，再重組
{ "tool": "bm_pattern_neighbors", "args": { "pat_id": "PAT_01" } }
{ "tool": "bm_pattern_recombine",
  "args": { "session_handle": "…", "base_pattern_ids": ["PAT_01", "PAT_31"],
            "innovation_goal": "把低價附加銷售翻轉為訂閱制" } }

// 3) 將回傳的 proposed_canvas_diffs 逐項一鍵寫回（block_name 即 diff 的區塊鍵）
{ "tool": "bm_canvas_update_block",
  "args": { "session_handle": "…", "block_name": "VALUE_PROPOSITION",
            "action": "ADD", "items": [{ "text": "…" }] } }
```

`bm_pattern_recombine` 的 `base_pattern_ids` 可混用 PAT id 與 21 清單模式名稱；回傳的
`proposed_canvas_diffs` 每項已 shaped 為 `bm_canvas_update_block` 的輸入（`block_name` +
`items`），代理可直接一鍵寫回，無須轉接。

## Development 開發

```bash
npm install
npm run build   # tsc → dist/
npm test        # vitest, 305 tests
npm start       # run the server over stdio
```

Architecture: `src/server.ts` (MCP wiring) · `src/handlers/` (tools & prompts) ·
`src/engine/` (canvas, patterns, recombination, stress, simulator, Monte Carlo,
hypothesis, sessions) · `src/schema/` (zod schemas) · `tests/` (vitest).

## License 授權

[MIT](LICENSE) © 2026 Nowng

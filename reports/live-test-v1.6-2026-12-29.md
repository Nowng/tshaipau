# tshaipau v1.6.0 實機測試報告（兩輪彙整）

**日期**：2026-12-29
**受測版本**：v1.6.0（`bin/tshaipau-mcp.mjs` bundle；main 合併 v1.6-transport-pi 後）
**測試環境**：pi session 內直連 tshaipau MCP server（已透過 `pi install` 裝至系統）
**測試方法**：
- 第一輪：單 session（鑫盾算力）全 22 工具巡禮＋公式手工驗算
- 第二輪：雙 session 隔離 × report 生命週期 × 脆弱財務情境 × schema 錯誤路徑

**總結果**：44 項情境全數如預期；2 個观察點（非阻斷性）立案 v1.6.1 development cycle。

---

## 一、第一輪——鑫盾算力（GPU 出租與交換商店）

**情境**：光華商圈實體店＋會員積分制＋48h 到府換卡 SLA；震央＝Resource-driven
**Session**：bmsess_d2657d7b（測試時有效；24h TTL）

### 1.1 公式正確性（手工驗算全數吻合）

| 指標 | 輸入 | 期望值 | 實際輸出 | 判定 |
|---|---|---|---|---|
| LTV | ARPU 3500 / GM 1.0 / churn 0.06 | 58,333 | 58,333 | ✅ |
| Payback | CAC 4200 / ARPU 3500 | 1.2 月 | 1.2 | ✅ |
| LTV/CAC | 58,333 / 4,200 | 13.89 | 13.89 | ✅ |
| MRR | 145 客戶 × 3,500 | 507,500 | 507,500 | ✅ |
| 36 月現金 | 期初 2M、opex 380k | 正且成長 | 13.4M | ✅ |

### 1.2 跨工具整合（session 共享狀態）

- **Pitch deck 自動讀取模擬快取**：第 4/5 頁自帶 `financial_evidence`（ltv_cac 13.9、payback_months 1.2），第 5 頁直接寫出「LTV/CAC ＝ 13.9，達規模化健康線」——財務模擬結果自動注入簡報。
- **Composite stress test 三層優先序**：explicit ＞ session_cache ＞ none；session_cache 路徑正確抓到剛跑的參數（score 53 ELEVATED、壓力情境第 5 月現金轉負、第 2 月融資預警）。
- **Storyboard／epicenter 讀取真實 canvas**：敘事 9 拍引用「GPU 庫存池 RTX 4090/A100/H100 分層」「會員積分制」等實際內容，非 boilerplate。
- **Epicenter 約束落地**：「電力配額／跨境合規」約束確實出現在 canvas_hints 的 KEY_RESOURCES／KEY_ACTIVITIES 主軸提示中。

### 1.3 商業模式開發工具（5 支全過）

| 工具 | 結果 |
|---|---|
| bm_epicenter_ideation | Resource-driven 主軸、2 方向各 5 個 Gassmann 模式引用（含 PAT_05 物物交換——與「交換商店」概念呼應） |
| bm_pattern_search / neighbors / recombine | 「交換」→ PAT_05；三模式重組產出 Gassmann 90% 法則假設＋5 區塊 canvas diffs（僅提案、未寫入，設計正確） |
| bm_decoupling_analysis | 5 段 CVC（GPU 產業在地化）、5 個摩擦點、最大缺口 Evaluate |
| bm_hypothesis_matrix | 3 個最風險假設 × Desirability/Viability/Feasibility 各配 MVP 實驗 |
| bm_scenario_stress_test | SUPPLY_CHAIN_SHOCK sev4 → 3 區塊衝擊＋3 條存活建議 |

### 1.4 財務模擬工具（4 支全過）

| 工具 | 結果 |
|---|---|
| bm_financial_simulator | Pay-per-use → HEALTHY；GM=1.0 假設文件化在 notes |
| bm_simulation_run | 36 月全序列＋融資預警（健康事業正確回傳 null） |
| bm_sensitivity_analysis | 蒙地卡羅 P10/P50/P90＋tornado |
| bm_simulation_feedback_loop | 雙路徑：健康輸入→空診斷；不健康輸入（payback 18/churn 15%/runway 3）→A/B/C 三條全觸發且各自路由到正確 canvas 區塊 |

### 1.5 非缺陷觀察（3 項，查證後確認為預期行為）

1. **Tornado churn impact_range = 0**：工具為無狀態設計（引擎預設 arpu 100 尺度），該尺度下任何 churn 值客戶基都歸零→final cash 三點相同→range 0（src/engine/monte_carlo.ts:340-359）。數學一致，非缺陷。
2. **Composite 無 explicit 參數且無快取→"none" 層**：設計如此；第二輪已補測 session_cache 路徑。
3. **PAT_05 neighbors 空陣列**：gassmann55 KB 中 PAT_05 的 edges 本來就是空的（`combines_well_with: []`），如實回傳。

---

## 二、第二輪——雙 session 隔離 × 生命週期 × 錯誤路徑

**設計**：v1＝鑫盾算力（九塊全滿、report 已鎖定）；v2＝麺屋 嵐（深夜拉麵、僅 VP 區塊、脆弱財務參數）
**Session 記錄**：v1＝bmsess_6b8bfa13-7358-4718-83c5-97e5f4f3af31；v2＝bmsess_2f199a42-dcd7-43c5-8e00-1b71e44da590（測試時有效）

### 2.1 Session 隔離（本輪核心，全過）

| 測試 | 結果 |
|---|---|
| 讀隔離：v2 storyboard | 敘事只含拉麵內容（限量 80 碗／深夜限定／現金行動支付）、零 GPU 字樣、正確列出 8 個尚缺區塊 |
| 寫隔離：simulation 快取 | v2 跑完脆弱參數後，v1 composite 仍讀到 **v1 自己的快取**（每客戶 MRR 2450＝v1 arpu 3500×0.7 降價冲击；acquisition 16800＝4×v1 cac 4200；opex 400000）；v2 參數（120/300/40000）零洩漏 |
| 視角順序 | Investor_Pitch 價值主張先講（與第一輪 Internal 內而外／Journey 顧客先不同） |

### 2.2 Report 生命週期（全過＋观察點 A）

generate v1 → generate v2（version 1→2 ✓）→ finalize（finalized_at 寫入 ✓）→ 锁定後 generate → 4001 拒絕 ✓

**观察點 A**：finalize 重跑回傳 SUCCESS 並**更新 finalized_at**——lock 只擋 generate、不擋重新 finalize。

### 2.3 財務模擬（拉麵脆弱情境，公式全吻合）

參數：arpu 120、cac 300、monthly_churn_rate 0.15、fixed_opex_monthly 40000、starting_cash 200000、initial_customers 50、months 12

- LTV = 120/0.15 = **800** ✓
- LTV/CAC = 800/300 = **2.67**（<3 → `ltv_cac: false` ✓）
- Payback = 300/120 = **2.5**（<12 → true ✓）
- first_negative_month 6、recommended_fundraising_month 2、insolvent_at_launch false ✓

### 2.4 Schema 紀律（錯誤路徑全數如實拒絕）

- `simulation_run` 參數名嚴格：monthly_churn_rate／fixed_opex_monthly／starting_cash（錯誤名稱被拒）
- composite `scenarios` 必填 minItems 2 maxItems 4（6 種情境 enum、severity 1-5）
- storyboard perspective enum 嚴格（Investor_Pitch；"Pitch" 被拒）
- 未知 session → 4003 ✓

### 2.5 非缺陷澄清（month-1 現金）

Month-1 現金 149,440 與陽春公式（154,440）差 5,000：查證 src/engine/monte_carlo.ts:154-161——t=0 啟動 cohorts 收購扣除為文件化行為（LAUNCH_CASH_RATIO 30% 預算、seed 以 initial_customers 為上限：50×300=15,000）。月 2 起完全內部一致。非 bug。

### 2.6 观察點 B（錯誤訊息語義）

「無報告」與「已鎖定」都回 4001 Canvas_Logic_Conflict；未知 session 回 4003 Session_Expired（而非 NotFound）。呼叫端無法從 code/message 區分原因。

---

## 三、观察點 → v1.6.1 立案

| # | 观察點 | 性質 | 處置 |
|---|---|---|---|
| A | report_finalize 可重入（double-finalize re-stamp finalized_at） | v1.1 review M1 carryover（README 已文件化、未修） | 立案 bm-req-report-finalize-guard |
| B | 錯誤訊息語義混用（4001 多義／4003 不辨 session 狀態） | v1.1 錯誤碼 policy「不新增錯誤碼」之語義延伸副作用 | 立案 bm-req-error-message-semantics |

兩點皆非阻斷性；修法方向與決策記錄見 v1.6.1 design record（docs/superwagui/specs/）。

---

## 四、結論

> tshaipau v1.6.0 在真實商業情境下完全可用：商業模式開發（震央發想→模式重組→脱鉤稽核→假設驗證）與財務模擬（單位經濟→蒙地卡羅→回饋閉環）是一條完整打通的工作流；工具間共享 session 狀態的整合設計在實體隔離上驗證成功。兩輪合計 44 項測試情境全數如預期，唯二观察點屬語義/文件層面、不影響正確性，已立案 v1.6.1 cycle 處理。v1.6 的 transport/packaging 改動（HTTP transport、pi bundle、版號 1.6.0）未造成任何回歸。
# v1.8.0 完整實機測試報告 — GPU 出租、交換商店（VPC＋MC 百分位＋NRR 回歸）

日期：2026-12-30
測試方式：直接 spawn「系統已安裝」的 bundle（pi package: `git:github.com/Nowng/tshaipau`，
`node bin/tshaipau-mcp.mjs`，stdio JSON-RPC）——驗證的是系統上的最新安裝版，非 repo 工作樹。
測試脚本 `/tmp/v18-live-test.mjs`（harness，不入 repo，沿 v1.7 惯例）。
前置：v1.8 cycle pipeline DONE（HEAD `23134f9`）、installed version 1.8.0、repo suite 523/523。

## 情境

虛擬事業「GPU 出租、交換商店」延伸 v1.6/v1.7 情境，本輪加重：

- **九宮格**：CS/VP/CH/RS/KP/CR/COST 各 2 項＋KEY_PARTNERS 7 項（overflow 測試）、
  KEY_RESOURCES/KEY_ACTIVITIES 留空（空白著色測試）、內含特殊字元 `<測試>`／`A&B`（跳 escape 測試）。
- **VPC 七區塊**：CUSTOMER_JOBS 3 項（含 job_type）、PAINS/GAINS/CS/PS 各 2、
  PAIN_RELIEVERS 7（overflow）、GAIN_CREATORS 2（含 REMOVE 測試）；另跑無 VPC／最小 VPC 對照 session。
- **財務**：cac=5000、arpu=2000、churn=0.05、exp/contr 案例、fixed_opex=30000、
  starting_cash=500000、months=12、trials=3000（cash_percentiles）。

## 結果：48/48 PASS

| 組 | 涵蓋 | 結果 |
|----|------|------|
| A1–A4 | handshake version=1.8.0；tools/list＝25（含三新工具）；名單＋注册順序；prompts/list＝4 | 全過 |
| B1–B7 | canvas_create→update_block 兩批→render：block_counts 正確、SVG 跳 escape、overflow「⋯ 共 7 項」、三色著色 | 全過 |
| C1–C7 | VPC lazy creation（首寫建 canvas）、單筆/批次 ADD、overflow 7 項、item ids、合法 REMOVE、job_type 超集行為 | 全過 |
| D1–D3 | 非法 REMOVE 整批回滾（4001 Canvas_Logic_Conflict）、非法 block_name（-32602 列舉）、未知 session（4003 Session_Not_Found） | 全過 |
| E1–E7 | vpc_render 七區塊計數、回滾生效（D1 批次未殘留）、跳 escape、著色（全有內容→#d4edda＋#f5f5f5／空白→#eeeeee）、繁中標籤、無 VPC→4003 Session_No_Vpc、最小 VPC 對照 | 全過 |
| F1–F6 | report v1 九宮格＋VPC section（svg count=2）、跳 escape、無外部資源、finalize 冪等（v1.6.1 回歸：already_finalized=true＋ts 不變）、完稿後 generate→4001 Report_Already_Finalized、純加法保證（無 VPC session 無 VPC section） | 全過 |
| G1–G5 | financial_simulator nrr=0.97^12×100＝69.38423609954378 精確；v1.8 T1 clamp（病理負 factor→0 不假陽性）；simulation_run nrr=1.07^12×100＝225.2191588960825 精確；benchmarks_met.nrr 旗標一致；exp/contr 缺省 0 向後相容（0.98^12×100＝78.47167237347999＋flag false） | 全過 |
| H1–H6 | cash_percentiles：trials/insolvency/逐月 p10≤p50≤p90（12 月）；同 seed 深相等；不同 seed 輸出不同（arpu 連續 range）；寬 ≥ 窄 churn range；負路徑三案全 -32602；無 range/無 seed 成功 | 全過 |
| I1–I3 | sensitivity seed pass-through 深相等；無 seed 向後相容；base override 生效 | 全過 |

## 實測值摘錄

- G1 `69.38423609954378` vs 手算 `0.97^12×100` — 精確吻合；G3 `225.2191588960825` vs `1.07^12×100` — 精確吻合
- G5 `78.47167237347999` vs `0.98^12×100` — 精確吻合（v1.8 前向後相容釘住）
- F4 finalize 冪等：`#1 finalized_at=2026-12-30T00:28:18.595Z`、`#2 already_finalized=true`＋ts 不變
- H3 seed 敏感實證：arpu range {500,5000} 下 seed42 p50[0]=395847.29… ≠ seed43 p50[0]=395231.61…

## 觀察（非產品 bug）

- **O1 — churn-only range 的 seed 不敏感（量化落點）**：`runSimulation` 的
  `lostCustomers=Math.floor(active×churn)` 把 churn∈[0.02,0.10] 量化為離散 {0,1,2,3}，
  現金 support 僅 4 階（間距 2000）；p10/p50/p90 分位落點在兩個 seed 下都落在同一 tie bucket
  → churn-only range 時不同 seed 輸出恆同（36 點零差異）。**rng 確實消耗**——arpu 連續 range 下
  seed42≠seed43 實測證實；quantization 是 v1.1 既有 floor() 契約（523 測試釘住），非 v1.8 缺陷。
  實測断言已改用 arpu 連續 range 驗證 seed 敏感（H3）。
- **O2 — 首輪 G4/G5 FAIL 為脚本路徑錯**：`benchmarks_met` 巢狀於 `unit_economics` 下
  （`src/engine/monte_carlo.ts:99-105`），首版脚本讀頂層→undefined。Server 正確（測試釘住），
  脚本修正後全過。
- **O3 — H4 斷言偏弱**：本情境現金規模（500k vs 月淨流入）下寬/窄 churn range 皆 risk=0，
  「寬 ≥ 窄」成立但無鉴别力；倒閉路徑由引擎測試（tests/）覆蓋，實機端維持結構斷言即可。

## 產物（供審核）

`docs/superwagui/reports/live-artifacts/2026-12-30-gpu-shop-v18/`：

| 檔案 | 大小 | 內容 |
|------|------|------|
| `canvas.svg` | 3593 B | 九宮格：#eeeeee×2（KR/KA 空）、#d4edda×7、#f5f5f5×9、「⋯ 共 7 項」overflow |
| `vpc.svg` | 3081 B | VPC 七區塊：#d4edda×7、#f5f5f5×7、無空白區 |
| `report-v1.html` | 9827 B | 完稿前：九宮格＋VPC section（內嵌 svg count=2） |
| `report-final.html` | — | finalize 後完稿版 |

## 結論

v1.8 三新工具（`bm_vpc_update_block`／`bm_vpc_render`／`bm_cash_percentiles`）＋
NRR/clamp／sensitivity seed-base／finalize 冪等等回歸，**系統安裝版實機 48/48 全過**。
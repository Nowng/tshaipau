---
id: bm-req-tool-financial
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_financial_simulator：單位經濟學與 ARR/MRR 試算
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 233
    endLine: 249
    digest: sha256:a84f8023ffb7af526648952e122ce777a5a28fc14817fc01a1e9e65cda4d41b3
    certainty: static
edges:
  - type: related_to
    to: bm-dd-simulation-tools
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_financial_simulator (unit economics + ARR/MRR) in
      src/engine/simulator.ts; verified by tests/simulator.test.ts + positivity
      guards in tests/simulation.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: semantic-compare-2026-12（batch 2/6 simulation/finance/report
      researcher）：結論=漂移待拍板；單位經濟學半部成立（LTV=ARPU×GM%/churn、Payback=CAC/(ARPU×GM%)：src/engine/simulator.ts:29-33
      常數＋:73-87 判斷；HEALTHY 需 LTV/CAC≥3.0 且 payback<12；churn=0→CAUTION
      :55-63；缺輸入→INSUFFICIENT_DATA :40-48；pricing enum bm_schemas.ts:55-60 與
      v1.0.0 source 一致）；但 ARR/MRR 半部不成立：SimulatorResult 無 ARR/MRR
      欄位（simulator.ts:21-27）、grep ARR src/ 僅 patterns.json
      靜態文字、工具描述（tools.ts:515-517）已不提 ARR/MRR——經常性收入建模已移轉
      bm_simulation_run（monthly mrr=active×arpu，monte_carlo.ts
      runSimulation）、ARR 全代碼無計算。待拍板：(a) re-scope 規格（title/writeback 移除
      ARR/MRR、經常性收入主張改指 bm_simulation_run、可選 ARR 記 deferred、v1.0.0 source
      [233-249] 加註解或 supersession）或 (b) 視 ARR/MRR 為 lost feature 立檔案
  - at: 2026-12-29
    by: agent
    action: note
    note: sensei 准 2026-12-29（①.2.b）：ARR/MRR 歸檔為 lost feature。事實：SimulatorResult 無
      ARR/MRR 欄位（simulator.ts:21-27）、MRR 現居 bm_simulation_run（monte_carlo.ts
      runSimulation，mrr=active×arpu）、ARR 全代碼無計算；工具描述已不提
      ARR/MRR（tools.ts:515-517）。決策：規格現狀保留（title 與 v1.0.0 source [233-249] 為
      immutable 引用不更動），本條即存查檔案；ARR/MRR 實作還原列後續 cycle 候補
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.6 §B 立案（sensei 拍板 option b）：v1.0.0 Spec（L233-249）主張 bm_simulation_run
      輸出含 ARR/MRR，現行實作無此二欄（SimulatorResult={ltv, ltv_cac_ratio, payback_months,
      verdict, notes}，src/engine/simulator.ts:21-27）；MRR
      僅引擎內部（src/engine/monte_carlo.ts，mrr=active×arpu）；ARR 全 codebase
      無計算處；工具描述已不宣傳（src/handlers/tools.ts:515-517）。決策：lost feature 立案、不實作——詳見
      bm-dd-arr-mrr-lost-feature。
---


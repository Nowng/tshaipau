---
id: bm-req-tool-stress
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_scenario_stress_test：What-if 壓力測試
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 216
    endLine: 232
    digest: sha256:1ce82b508592176dbe545726b245ef20ca51688d436c79d33e076159c486c113
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: edit
    note: apply confirmed alignment decision
  - at: 2026-12-25
    by: agent
    action: edit
    note: apply confirmed alignment decision
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_scenario_stress_test (what-if) in
      src/engine/stress.ts; verified by tests/stress.test.ts (stressTest + MCP
      round trips). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 2/6 simulation/finance/report researcher）：結論=措辭更新；工具名＋what-if 語義成立（bm_scenario_stress_test tools.ts:495-497；StressResult stress.ts:18-22；severity 1-5 預設 3 stress.ts:212；shocks 隨 severity 縮放 :24-31）；過時措辭：v1.0.0 source [216-232] 仍列 5 個 CamelCase 情境、現行代碼 6 個 UPPER_SNAKE 值（bm_schemas.ts:45-52 含 DECOUPLING_BREACH）——已由 bm-dd-scenario-enum（final 2026-12-25）核定、spec review note 已記『apply confirmed alignment decision』、舊名現回 -32602；歸類措辭更新而非漂移（store 程序已裁決）；若欲引用範圍反映現狀、re-cite 或加 supersession edge 至 bm-dd-scenario-enum"
  - at: 2026-12-29
    by: agent
    action: note
    note: "sensei 准 2026-12-29（②措辭更新）執行結果：經查本檔 title/body 無過時規範文字可改（title『工具 bm_scenario_stress_test：What-if 壓力測試』仍精確）；5 CamelCase→6 UPPER_SNAKE 差異已由 bm-dd-scenario-enum（final 2026-12-25）裁決並記錄於上方 T5 note；sensei ② 限純文字、不動 status/結構，故不加 supersession edge"
---


---
id: bm-dd-scenario-enum
type: design-decision
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.9
title: 對齊決策：壓力測試情境 enum 命名統一（終版：第三組 UPPER_SNAKE_CASE）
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
    by: sensei
    action: note
    note: 2026-12-25 使用者拍板：決策 3＝加：情境命名以 Spec 為準，enum 加入第 6 值 Decoupling_Attack（共 6
      值）。已更新至 bm-req-tool-stress。
  - at: 2026-12-25
    by: sensei
    action: transition
    note: 決策 3＝加：情境命名以 Spec 為準，enum 加入第 6 值 Decoupling_Attack（共 6 值）。已更新至
      bm-req-tool-stress。
  - at: 2026-12-25
    by: agent
    action: note
    note: 2026-12-25 實作偏離記錄（Task 6 review O-1）：程式碼實際
      enum（src/schema/bm_schemas.ts:41-47）為 Market_Collapse / Regulatory_Shock /
      Tech_Disruption / Cost_Explosion / Competitor_Blitz /
      Decoupling_Attack，與本決策「情境命名以 Spec 為準」（Competitor_Price_War /
      Supply_Chain_Disruption / Customer_Churn_Spike / Regulatory_Ban /
      Free_Substitute + Decoupling_Attack）不一致。此偏離源自 Task 2（commit 0ac0349）並經
      task-2-review.md 接受、tests/schema.test.ts pin 住。待使用者裁决：改程式對齊
      spec，或修訂本決策記錄現行命名。
  - at: 2026-12-25
    by: sensei
    action: note
    note: 採用上級 agent 最佳實踐建議第三組命名（UPPER_SNAKE_CASE 六值），取代 Spec 原命名與 Task 2 舊命名。O-1
      closed。
  - at: 2026-12-25
    by: agent
    action: edit
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 4/6 skills researcher）：結論=無漂移；D-4 已閉：enum 定義於 src/engine/types.ts:12-17，與決策一致"
  - at: 2026-12-29
    by: agent
    action: note
    note: "correction-2026-12（review fix，T7；review del_my8bagtt_c5r8 Important #1）：上方 T5 note 引用 src/engine/types.ts:12-17——該檔案從未存在（0 git 歷史）；SCENARIO_TYPES 實際位置＝src/schema/bm_schemas.ts:45-52（6 個 UPPER_SNAKE 值：COMPETITOR_PRICE_WAR、SUPPLY_CHAIN_SHOCK、CUSTOMER_CHURN_SPIKE、REGULATORY_RESTRICTION、FREE_SUBSTITUTE_LAUNCH、DECOUPLING_BREACH；:44 註解記錄來源為本決策 bm-dd-scenario-enum final 2026-12-25）。核實：與本決策「UPPER_SNAKE_CASE 六值」一致——「無漂移／D-4 已閉」結論成立，僅修正路徑引用。"
---


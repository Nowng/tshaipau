---
id: bm-dd-simulation-tools
type: design-decision
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.6
title: 對齊決策：Skill 4 引用的 3 支模擬工具未見於 v1.0.0 Spec
sources:
  - path: ideas/MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation
      Skill).md
    startLine: 1
    endLine: 43
    digest: sha256:b705fd4a0bfd88768dbed0f484ed0f957aee40f6c0e1085409f051def253b470
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 233
    endLine: 249
    digest: sha256:a84f8023ffb7af526648952e122ce777a5a28fc14817fc01a1e9e65cda4d41b3
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-simulation-run
  - type: related_to
    to: bm-req-tool-sensitivity
  - type: related_to
    to: bm-req-tool-feedback-loop
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: sensei
    action: note
    note: 2026-12-25 使用者拍板：決策 1＝選項 A：新增 bm_simulation_run / bm_sensitivity_analysis
      / bm_simulation_feedback_loop 三支工具（已建立 bm-req-tool-simulation-run /
      -sensitivity / -feedback-loop）；bm_financial_simulator 保留做基準單位經濟學運算。
  - at: 2026-12-25
    by: sensei
    action: transition
    note: 決策 1＝選項 A：新增 bm_simulation_run / bm_sensitivity_analysis /
      bm_simulation_feedback_loop 三支工具（已建立 bm-req-tool-simulation-run /
      -sensitivity / -feedback-loop）；bm_financial_simulator 保留做基準單位經濟學運算。
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 4/6 skills researcher）：結論=無漂移；D-3 已閉：simulation/feedback/stress 工具如設計實現、無 financial.ts（src/engine/）"
---


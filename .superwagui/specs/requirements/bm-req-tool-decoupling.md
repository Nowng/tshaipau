---
id: bm-req-tool-decoupling
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_decoupling_analysis：Teixeira CVC 脫鉤分析
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 175
    endLine: 198
    digest: sha256:ad24575cf18fe8344d643de4ad9b74cc60ded57a9294d14131b0643548659d79
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_decoupling_analysis (CVC 5-stage cost aggregation +
      friction) in src/engine/recombination.ts decouplingAnalysis(); verified by
      tests/recombination.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；decouplingAnalysis()（src/engine/recombination.ts:400）；CVC_STAGES 五階 Evaluate/Choose/Pay/Use/Dispose（bm_schemas.ts:27）；total_cost_by_stage/friction_points/biggest_gap（平手取 CVC 順序）全部成立；空 steps→4002 Decoupling_Steps_Empty；輸入契約無金額欄位、每 step=1 成本單位（docblock :396）與 v1.0 一致"
  - at: 2026-12-29
    by: agent
    action: note
    note: "sensei 准 2026-12-29（③.5 Item 1→(c) 保留兩 taxonomy＋記錄映射）：兩套分類 measuring 不同維度、無一一映射——三類活動（價值創造/收費/侵蝕，src/handlers/prompts.ts:72,86,90,115）描述活動在 CVC 中的角色（prompt guidance 層）；cost_type（Financial/Time/Effort，src/schema/bm_schemas.ts:64）描述向顧客收取的成本種類（結構化輸入契約，v1.0 Spec:192 static digest＋tests/schema.test.ts:214-245＋tests/recombination.test.ts 釘住）。映射 heuristic：收費→Financial/Time、侵蝕→Time/Effort、創造類活動仍須填 cost_type；三類活動以 prompt guidance 實作而非 schema 欄位（設計使然、非遺漏）。可選 follow-up（DISRUPTION_AUDIT_SOP 補一句 cost_type 填寫要求）列後續 cycle 候補"
---


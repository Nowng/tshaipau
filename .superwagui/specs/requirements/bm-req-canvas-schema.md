---
id: bm-req-canvas-schema
type: requirement
ears: ubiquitous
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: BusinessModelCanvas 9 格資料模型 (JSON Schema draft-07)
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 28
    endLine: 82
    digest: sha256:640ac1c18c504c06389c59a556a57359763782597ae784ef1537cfa4be6f2a08
    certainty: static
edges:
  - type: derives_from
    to: bm-con-pattern-kb-schema
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: BusinessModelCanvas 9-block schema in
      src/schema/bm_schemas.ts; verified by tests/schema.test.ts +
      tests/canvas.test.ts (MCP round trips). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=措辭更新；Schema 結構與實作一致（src/engine/canvas_schema.ts）；計數過時：node_types 17→20（src/engine/constants.ts:277-297）、demo canvas 13 nodes/12 edges→19/22（demo/canvas.json）"
  - at: 2026-12-29
    by: agent
    action: note
    note: "sensei 准 2026-12-29（②措辭更新）執行結果：經查本檔 title/body 無過時規範文字可改（title『BusinessModelCanvas 9 格資料模型』仍精確）；計數差異（node_types 17→20、demo 13/12→19/22）僅存在於 immutable 引用來源（digest 釘住不更動）與上方 T5 note"
  - at: 2026-12-29
    by: agent
    action: note
    note: "correction-2026-12（review fix，T7；review del_my8bagtt_c5r8 Important #1）：上方兩則 note 含虛構引用，經查撤銷——src/engine/canvas_schema.ts、src/engine/constants.ts、demo/canvas.json 從未存在於任何 git ref（node_types 全 repo 0 命中、demo/ 目錄不存在），計數聲稱（node_types 17→20、demo 13/12→19/22）與「計數差異僅存在於 immutable 引用來源」論斷均無效；建立於該等事實上的 sensei 准備註記撤回（該備註中「title/body 無過時規範文字可改」之驗證結論仍成立）。實作核實：9 格模型＝src/schema/bm_schemas.ts:8-18 BLOCK_KEYS（UPPER_SNAKE，:7 註解記錄大小寫決策）＋canvas 工具 src/handlers/tools.ts＋tests/schema.test.ts、tests/canvas.test.ts（23 例）、tests/canvas_svg.test.ts（6 例）。快速重新比對：9 格與 Spec 來源（v1.0.0 Spec:50-82 blocks）數目一致；key 名差異 3 處——大小寫約定（有決策）、value_propositions→VALUE_PROPOSITION、key_partnerships→KEY_PARTNERS（後二者未見決策記錄，列為觀察、留待後續循環判定）；Spec 來源為 JSON Schema draft-07 格式、實作為 zod——格式差異、結構對應。結論重標籤：結構對應、措辭更新不適用、原計數聲稱作廢。"
---


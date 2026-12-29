---
id: bm-req-tool-pattern-search
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 工具 bm_pattern_search：商業模式知識庫檢索
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 142
    endLine: 174
    digest: sha256:51dd1d165c7fa1b4f46684177738639584a0cda92d5cc82afb835819188b942f
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 286
    endLine: 296
    digest: sha256:d247874290d09aec2223640c52ecbb043e4081287f4f59eda9dd3f5ae50fc3e7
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
    note: "Task 10 writeback: bm_pattern_search in src/engine/pattern_db.ts over
      src/data/patterns.json; verified by tests/pattern_db.test.ts
      (loadPatterns/searchPatterns + MCP round trips). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=措辭更新；searchPatterns 檢索語義全部成立（src/engine/pattern_db.ts:212；query/category/decoupling_stage 三 filter 保留；空結果→4002 Pattern_NotFound 絕不回空陣列）；過時點：現為雙庫（source 參數 biglist21/gassmann55/all 預設 all）、無參預設回 76 筆而非 21（tests/pattern_search_ext.test.ts 釘住）、+source/dimension/pat_id 增量可選參數（src/schema/bm_schemas.ts:146）；向後相容；v1.1 變更同樣無 store spec 覆蓋"
  - at: 2026-12-29
    by: agent
    action: note
    note: "sensei 准 2026-12-29（②措辭更新）執行結果：經查本檔 title/body 無過時規範文字可改（title『工具 bm_pattern_search：商業模式知識庫檢索』仍精確）；雙庫/76 筆/增量參數差異僅存在於 immutable 引用來源（digest 釘住不更動）與上方 T5 note；gassmann55 專屬規格節點另於後續 pipeline 循環補上（③.1 准）"
---


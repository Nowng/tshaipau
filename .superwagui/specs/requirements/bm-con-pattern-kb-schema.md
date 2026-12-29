---
id: bm-con-pattern-kb-schema
type: constraint
ears: ubiquitous
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 模式知識庫 9 欄位 Schema 與 21 模式清單（BigList21）；v1.1 Gassmann55 雙庫擴充（55 卡、8 欄位）
sources:
  - path: ideas/MCP AI 代理專用：完整商業模式大清單與規劃 Schema.md
    startLine: 8
    endLine: 221
    digest: sha256:8f394ae14acbb4427b57ab5e83f7edb9fcca3e0d7f529c0a56f0d202888b898f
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
    note: "Task 10 writeback: 9-field pattern schema + 21 patterns in
      src/data/patterns.json + src/engine/pattern_db.ts; verified by
      tests/pattern_db.test.ts (loadPatterns/searchPatterns). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=措辭更新；9 欄位 Schema 與 21 模式清單全部成立（src/data/patterns.json 每筆 9 key＝src/engine/pattern_db.ts:59 interface Pattern；tests/pattern_db.test.ts 釘住 21 筆與類別計數）；但知識庫已擴為雙庫 76 模式：src/data/gassmann55.json（55 卡、8 欄位 schema）v1.1 整合、無 store spec 覆蓋——待 sensei 拍板（補 spec 節點並更新本規格範圍描述）；保真註記：risk_implementation_barriers 為合成欄位（pattern_db.ts docblock 明言非逐字轉錄）"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "sensei 准 2026-12-29（②措辭更新）：標題範圍描述更新為雙庫現況（BigList21 21 模式 9 欄位＋Gassmann55 55 卡 8 欄位，src/data/gassmann55.json）；gassmann55 專屬規格節點另於後續 pipeline 循環補上（③.1 准）"
---


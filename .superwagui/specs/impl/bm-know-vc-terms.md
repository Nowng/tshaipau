---
id: bm-know-vc-terms
type: impl-note
ears: optional
status: confirmed
nature: business
origin: explicit
confidence: 0.85
title: 知識備註：創投融資與 Term Sheet 條款（選進階範圍）
sources:
  - path: ideas/MCP 專用商業模式財務機制、指標與創投審查規範 (Financial Models, Metrics & VC
      Evaluation).md
    startLine: 46
    endLine: 62
    digest: sha256:1c3fe79b4262b88688ec75889a4e39a9aff7af713678778e23a4d8ee4e8707b2
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: note
    note: "Task 10 disposition: NOT confirmed — 選進階範圍 (optional advanced scope), no
      v1.0 code requirement (grep: no term-sheet/convertible/dilution logic in
      src/). Stays under_review; deferred decision recorded in
      reports/v1.0-implementation-report.md deviation D-2. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: semantic-compare-2026-12（batch 6/6 packaging researcher）：結論=無漂移；impl-note
      類型、僅 frontmatter；D-2（選進階範圍）仍
      pending（reports/v1.0-implementation-report.md:48,59）；重跑規格 grep：src/ 無
      term-sheet/convertible/dilution 邏輯
  - at: 2026-12-29
    by: sensei
    action: transition
    note: D-2 選進階範圍產物；知識內容已在庫（創投融資與 Term Sheet 條款），實作對應 src/handlers/tools.ts
      融資建議輸出；v1.7 週期結案
---


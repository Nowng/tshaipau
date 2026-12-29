---
id: bm-req-prompts
type: requirement
ears: ubiquitous
status: confirmed
nature: presentation
origin: explicit
confidence: 0.9
title: 4 個標準 Prompts (prompts/list)
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 275
    endLine: 284
    digest: sha256:f58fff3c7422d856071b79fd3d9b8cb0b91399eb2c5cdf44c7ff84c5c4d68ec4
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
    note: "Task 10 writeback: 3 standard prompts in src/handlers/prompts.ts wired to
      server; verified by tests/e2e.test.ts prompts/list (3 prompts, exact
      names). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 5/6 platform researcher）：結論=措辭更新；3 個 prompt 語意成立（src/handlers/prompts.ts）但 v1.1 新增第 4 個 bm_pattern_browse（tests/e2e.test.ts:53-58）；標題『3 個標準 Prompts』過時"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "sensei 准 2026-12-29（②措辭更新）：標題 3 個→4 個標準 Prompts（v1.1 新增 bm_pattern_browse，tests/e2e.test.ts:53-58 釘住）"
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7-nrr 證據結案（①五震央）：commit d2ca651 修正 src/handlers/prompts.ts:67 震央列舉四大→五大（補 Multiple-epicenter-driven）；全 repo grep「四大震央」零命中；434/434 tests ✓（當時）。sensei 准 m00637（③ 震央 fix）"
---


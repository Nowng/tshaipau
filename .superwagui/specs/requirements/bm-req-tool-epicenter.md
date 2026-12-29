---
id: bm-req-tool-epicenter
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_epicenter_ideation：震央發想
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 199
    endLine: 215
    digest: sha256:dee0ddffc75764252208e4b5bcac8d89385db2d0985981f635b49ec45368f93c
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
    note: "Task 10 writeback: bm_epicenter_ideation (5 epicenters → canvas-block
      directions) in src/engine/recombination.ts epicenterIdeation(); verified
      by tests/recombination.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；epicenterIdeation()（src/engine/recombination.ts:574）；EPICENTERS 5 值含 Multiple-epicenter-driven（src/schema/bm_schemas.ts:35-41，store decision bm-dd-epicenter-5th）；EPICENTER_DIMENSIONS(:458)/EPICENTER_BLOCKS(:450)/canvas_hints 覆蓋 9 BLOCK_KEYS；tests/recombination.test.ts＋tests/epicenter.test.ts 釘住 5 震央各≥1 direction"
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7-nrr 證據結案（①五震央）：commit d2ca651 修正 src/handlers/prompts.ts 震央列舉四大→五大（補 Multiple-epicenter-driven）；全 repo grep「四大震央」零命中；EPICENTERS 5 值釘住 src/schema/bm_schemas.ts:35-41（bm-dd-epicenter-5th）。sensei 准 m00637（③ 震央 fix）"
---


---
id: bm-skill-2-ideation-recombine
type: requirement
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: Agent Skill 2：震央發想與模式重組（階段二）
sources:
  - path: ideas/MCP 專用 Agent Skill 2：震央發想與模式重組 (Ideation & Recombination Skill).md
    startLine: 1
    endLine: 41
    digest: sha256:7daae3f3549cc290732565aac5814939a7e628002d03dbdc0fbfbfc0cdec06ec
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-epicenter
  - type: related_to
    to: bm-req-tool-pattern-search
  - type: related_to
    to: bm-req-tool-pattern-recombine
  - type: derives_from
    to: bm-know-gassmann
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: Skill 2 SOP delivered via bm_workshop_facilitator +
      bm_pivot_strategy prompts; tools
      bm_epicenter_ideation/bm_pattern_recombine; verified by tests/e2e.test.ts
      + tests/recombination.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 4/6 skills researcher）：結論=無漂移；8/8 步驟（skills/bm-ideation-recombine/SKILL.md）；5 tests；步驟 5 實際以 bm_multi_revenue_simulation 做三情境比較（新工具、同意图）"
---


---
id: bm-know-gassmann
type: impl-note
ears: ubiquitous
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 理論備註：Gassmann 4D 神奇三角形與 90% 重組法則
sources:
  - path: ideas/MCP 專用商業模式理論與核心框架庫 (Theoretical Frameworks & Models).md
    startLine: 46
    endLine: 55
    digest: sha256:da1c64c46fae2cafb861afdeee5ed5a31766ed389b321941b17011ae94a0afde
    certainty: static
  - path: ideas/MCP 專用商業模式創新與動態演化引擎 (Innovation Mechanics, Recombination &
      Stress-Testing).md
    startLine: 15
    endLine: 31
    digest: sha256:80d89742066372105f2183ddc788beb55a7d755ce45d8c200b0d3642bb6095f4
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
    note: "Task 10 writeback: Gassmann 4D + 90% recombination rule implemented in
      src/engine/recombination.ts; verified by tests/recombination.test.ts
      (recombine/resolveBasePatterns). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；90% 法則逐字入碼（src/engine/recombination.ts:251-254 三法則＝對抗性/相似性/雙模式交叉）；4D＝Who/What/How/Why 為一級維度（bm_schemas.ts:31 DIMENSIONS、gassmann55.json dimension 欄位、EPICENTER_DIMENSIONS、dimension filter）；『創新須改≥2 維』動態制約未編碼屬設計選擇非漂移（如需強制檢查屬新功能、需走 pipeline）"
---


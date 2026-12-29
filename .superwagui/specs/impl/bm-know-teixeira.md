---
id: bm-know-teixeira
type: impl-note
ears: ubiquitous
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 理論備註：Teixeira 脫鉤理論（CVC 5 階、3 類活動、漏損公式）
sources:
  - path: ideas/MCP 專用商業模式理論與核心框架庫 (Theoretical Frameworks & Models).md
    startLine: 57
    endLine: 87
    digest: sha256:f9990b140165faa3d97053d55fb426328dab1040ce0ad031a5ac0145dbbdd569
    certainty: static
  - path: ideas/MCP 專用商業模式創新與動態演化引擎 (Innovation Mechanics, Recombination &
      Stress-Testing).md
    startLine: 33
    endLine: 43
    digest: sha256:92349385d214bdb02e49968c68289deed21bbf2725d25fc5f0bb3e8edc8a5897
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
    note: "Task 10 writeback: Teixeira CVC 5-stage decoupling analysis implemented
      in src/engine/recombination.ts decouplingAnalysis(); verified by
      tests/recombination.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；note 規範性主張（CVC 5 階分析已實作、已驗證）完全成立（與 bm-req-tool-decoupling 同組證據：recombination.ts:400＋tests/recombination.test.ts）；標題『3 類活動、漏損公式』自 v1.0 起從未入代碼或輸入 schema（COST_TYPES＝Financial/Time/Effort，bm_schemas.ts:64），非回歸；若欲實作屬新需求（先走 CLARIFYING 並補 spec）"
  - at: 2026-12-29
    by: agent
    action: note
    note: "sensei 准 2026-12-29（③.5 Item 1→(c)）澄清：標題『3 類活動、漏損公式』以 prompt guidance 文字實作（src/handlers/prompts.ts:72,86,90,115）而非 schema 欄位——屬設計決策、非遺漏或回歸；與 cost_type（Financial/Time/Effort）的映射與 heuristic 記錄於 bm-req-tool-decoupling 2026-12-29 note"
---


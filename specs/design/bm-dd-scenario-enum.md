---
id: bm-dd-scenario-enum
type: design-decision
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.6
title: 對齊決策：壓力測試情境 enum 命名統一
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 216
    endLine: 232
    digest: sha256:1ce82b508592176dbe545726b245ef20ca51688d436c79d33e076159c486c113
    certainty: static
  - path: ideas/MCP 專用商業模式創新與動態演化引擎 (Innovation Mechanics, Recombination &
      Stress-Testing).md
    startLine: 45
    endLine: 61
    digest: sha256:27d016730a3c7641a46f6895a4d2225485a50a7d1a265763ddea89fc7caafe55
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: sensei
    action: note
    note: 2026-12-25 使用者拍板：決策 3＝加：情境命名以 Spec 為準，enum 加入第 6 值 Decoupling_Attack（共 6
      值）。已更新至 bm-req-tool-stress。
  - at: 2026-12-25
    by: sensei
    action: transition
    note: 決策 3＝加：情境命名以 Spec 為準，enum 加入第 6 值 Decoupling_Attack（共 6 值）。已更新至
      bm-req-tool-stress。
---


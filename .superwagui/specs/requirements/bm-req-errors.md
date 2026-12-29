---
id: bm-req-errors
type: requirement
ears: unwanted
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 錯誤碼：JSON-RPC 標準 + 4001~4003 自訂
sources:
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
    note: "Task 10 writeback: JSON-RPC standard errors + 4001 Canvas_Logic_Conflict
      / 4002 Pattern_NotFound / 4003 Session_Expired in src/engine/errors.ts;
      verified by tests/session.test.ts (ToolError) + tests/e2e.test.ts (bad
      params → JSON-RPC error). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 5/6 platform researcher）：結論=無漂移；4001/4002/4003 碼與觸發點如規格（src/engine/errors.ts:5-12 等）；註：4002 复用為 Snapshot_NotFound（src/handlers/tools.ts:324）、resource-not-found 映射 -32602（src/server.ts:78-80），均非-blocking"
---


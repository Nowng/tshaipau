---
id: bm-con-tech-stack
type: constraint
ears: ubiquitous
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 技術棧約束：TypeScript + @modelcontextprotocol/sdk
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 298
    endLine: 325
    digest: sha256:a0c2236ea3cd9881b14c919dad43f184aa884c09934b205a2c6e36d104cd237e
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
    note: "Task 10 writeback: TypeScript + @modelcontextprotocol/sdk per
      package.json/tsconfig.json; npm run build clean, 216/216 vitest tests
      across 11 files. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 5/6 platform researcher）：結論=無漂移；TS ^7.1.2／SDK ^1.32.3／zod ^4.6.7／vitest ^5.1.2／Node 22 如規格（package.json:19-23、Dockerfile）；review note『216/216 tests, 11 files』過時（現 33 files）"
---


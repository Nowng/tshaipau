---
id: bm-req-transport
type: requirement
ears: ubiquitous
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: MCP 傳輸協定：JSON-RPC 2.0 (stdio + Streamable HTTP/SSE)
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 1
    endLine: 26
    digest: sha256:ea4c7f481431af05499a95fae713a030b34a16c22b0877d46770d226864fc432
    certainty: static
edges:
  - type: derives_from
    to: bm-con-tech-stack
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: note
    note: 2026-12-25 store 維護：修正 13 檔 spec 的無效 edge
      type（constrained-by/depends-on/grounded-in→derives_from、conflicts-with/uses/resolves→related_to、supersedes-source→supersedes），store
      現可正常開啟（34 nodes）。commit 0c1229e。實作進度：Task 1–5 done（commits
      bf9543b→97c35f9），Task 6 進行中。
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback — PARTIAL (deviation D-1): stdio transport implemented
      (src/index.ts StdioServerTransport) + JSON-RPC 2.0 via SDK, verified by
      tests/server.test.ts + tests/e2e.test.ts (InMemoryTransport). Streamable
      HTTP/SSE NOT implemented — plan v1.0 scope is stdio only; deferred to a
      later phase. Recorded in reports/v1.0-implementation-report.md.
      2026-12-25."
---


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
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 5/6 platform researcher）：結論=漂移待拍板；Streamable HTTP/SSE 未實現（src/+tests 0 命中；D-1 三次延期：reports/v1.0-implementation-report.md:42,47,58 → docs/superwagui/specs/2026-12-25-v1.1-polish-design.md:20）；僅 stdio（src/index.ts:3,7）；serverInfo 過時（規格 bm-orchestrator-server 1.0.0 vs 代碼 tshaipau 1.2.0，src/server.ts:58-59）；JSON-RPC 語意成立（src/handlers/tools.ts:150-176）"
  - at: 2026-12-29
    by: agent
    action: transition
    note: "v1.6 Task A writeback — drift resolved (D-1 closed): Streamable HTTP
      transport implemented (src/index.ts resolveOptions/main --transport http;
      src/server.ts startHttpServer — one McpServer per Mcp-Session-Id;
      tests/transport-http.test.ts 10 tests; full suite 453 passed; commits
      7fa860b). Legacy SSE intentionally NOT implemented (deprecated in MCP
      spec; deferred ×3 per review history above). 2026-12-29."
  - at: 2026-12-29
    by: agent
    action: note
    note: "serverInfo naming: spec source says bm-orchestrator-server 1.0.0,
      code reports tshaipau 1.6.0 (src/server.ts:66) — deliberate package
      rename (tshaipau); code kept as-is per v1.6 design §A. 2026-12-29."
---


---
id: bm-req-transport
type: requirement
ears: ubiquitous
status: under_review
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
  - type: constrained-by
    to: bm-con-tech-stack
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
---


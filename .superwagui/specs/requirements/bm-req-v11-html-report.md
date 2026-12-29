---
id: bm-req-v11-html-report
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: bm_report_generate / bm_report_finalize：HTML 商業模式報告出稿與完稿
sources:
  - path: docs/superwagui/specs/2026-12-25-v1.1-polish-design.md
    startLine: 1
    endLine: 135
    digest: sha256:d3f26b6ca3ba4114e8445fcfc1b3991023b6e34285c9f2f8c2385ca217f81c78
    certainty: static
  - path: docs/superwagui/plans/2026-12-25-v1.1-polish.md
    startLine: 1
    endLine: 172
    digest: sha256:e0b92daaa62f88f174d9ed63062f6b727d370ecfca17e7f2a02cd50d8966bdb2
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-storyboard
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 4 scope node (HTML report)"
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 4 writeback: src/engine/report_html.ts pure
      generateReportHtml/finalizeReport + ReportState in session.ts +
      registerReportTools (17 tools), commit 30de574; 343/343 green; review
      Approved 0C/0I/3M; M1 (double-finalize re-stamps finalized_at) carried to
      Task 6 docs note."
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 4 writeback confirmed: bm_report_generate/finalize single-file HTML
      with embedded SVG; commit 30de574; 343/343 green; review Approved
      0C/0I/3M."
  - at: 2026-12-29
    by: agent
    action: edit
    note: "v1.2 遷移 re-cite：docs/superpowers→docs/superwagui 路徑搬遷（T3）；digest 不變（內容相同）"
---


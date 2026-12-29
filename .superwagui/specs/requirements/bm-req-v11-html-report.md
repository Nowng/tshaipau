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
    digest: sha256:0fa688be52d7e4ea1863a7db177c2e3f2e1b6361e47652ad5fc22a301e142a3f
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
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 2/6 simulation/finance/report researcher）：結論=無漂移；兩工具契約一致：bm_report_generate（tools.ts:767-795：單檔 HTML、嵌入九區塊 SVG、inline styles、zh-TW、A4 @media print、無外部資源、全文 HTML escape；version 每次 generate 遞增；generate-after-finalize→4001；unknown session/no canvas→4003）＋bm_report_finalize（tools.ts:797-811：鎖定 finalized=true+ISO finalized_at；finalize-before-generate→4001）；engine src/engine/report_html.ts（finalizeReport pure function :177）；與 v1.1 design record 一致（docs/superpowers-sdd-2026-12-25-v1.1-polish-design.md:14,35,91-108、no-new-error-code :125）；tests/report.test.ts:7-10,151-171 釘住語義；M1 carryover（double-finalize re-stamp finalized_at、無 idempotence guard）已依 review note 文件化 README.md:288-289；『17 tools』/『343/343 green』為 writeback 時刻快照（commit 30de574）、現行 22 tools——audit trail 非漂移"
  - at: 2026-12-29
    by: agent
    action: note
    note: "correction-2026-12（review fix，T7；review del_my8bagtt_c5r8 Important #1）：上方 T5 note 引用 docs/superpowers-sdd-2026-12-25-v1.1-polish-design.md——該路徑從未存在（0 git 歷史）；實際 v1.1 design record＝docs/superwagui/specs/2026-12-25-v1.1-polish-design.md（T3 前位置 docs/superpowers/specs/，與上方 re-cite note 同檔、digest 不變）。逐行核實：:14（bm_report_generate/finalize 定義）、:35（完稿語義＋不新增錯誤碼）、:91-108（報告契約節）、:125（錯誤碼 policy「不新增錯誤碼…4001 語義延伸…4003 沿用…-32602」）皆與原 note 聲稱吻合——僅路徑字串誤植；其餘引用（tools.ts:767-795/797-811、report_html.ts:177、tests/report.test.ts:7-10,151-171、README.md:288-289）經 reviewer 核實為真。結論（無漂移）不受影響。"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "superwagui 整理 re-cite：plans/2026-12-25-v1.1-polish.md 標頭（line 3）與 Spec 路徑（line 11）superpowers→superwagui 用詞更新；行數不變（1–172），digest 同步更新"
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.6.1 立案（live-test 观察點 A）：M1 carryover（double-finalize re-stamp finalized_at、無 idempotence guard）正式收案為 bm-req-report-finalize-guard——handler 層冪等護衛：已完稿再呼叫回傳原 finalized_at＋already_finalized: true、不 re-stamp。修复後 README.md 未protect段落（現行 :322-323；上方 note 之 :288-289 為writeback 時刻快照）同步改寫。generate-after-finalize 維持 4001（流程錯誤），其 message 细化見 bm-req-error-message-semantics。設計：docs/superwagui/specs/2026-12-29-v1.6.1-finalize-guard-design.md:37-56"
---


---
id: bm-req-report-finalize-guard
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.7
title: When bm_report_finalize is called again on an already finalized report,
  the system shall return t...
sources:
  - path: reports/live-test-v1.6-2026-12-29.md
    startLine: 76
    endLine: 80
    digest: sha256:f340a7da970c37bc67f3a6531132f07945c67ad2c74c57bc3cb45eec65490323
    certainty: static
  - path: README.md
    startLine: 326
    endLine: 328
    digest: sha256:e7af6d2a87b91785a3976d3219e8764561f9ae9047554f32a211c6abb9a80c06
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-v1.6.1-finalize-guard-design.md
    startLine: 37
    endLine: 56
    digest: sha256:224f4f64ab9971e2f3fe1153da0b0e82b6c90bef799778a10c7eb6afb554792f
    certainty: static
  - path: src/handlers/tools.ts
    startLine: 934
    endLine: 1004
    digest: sha256:9cd986f8743a66ed468144642de3079932bb8f57b142e8a12370c7dc18a9dfe3
    certainty: static
  - path: src/engine/report_html.ts
    startLine: 203
    endLine: 209
    digest: sha256:ae7e9515245db43f53a377f2f7fdfb2eec1602f9e423276b584ee8175e87ce6e
    certainty: static
edges: []
review:
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: agent
    action: transition
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: agent
    action: transition
  - at: 2026-12-29
    by: agent
    action: edit
    note: "re-cite after T2/T3 implementation line shifts: README 322-323→323-325
      (troubleshooting table +1 row pushed the carryover note down; citation now
      spans the full idempotency note); src/handlers/tools.ts 744-814→763-845
      (report section boundaries: finalize doc line → end of
      registerReportTools; content now includes the v1.6.1 idempotent guard and
      cause-split docs)."
  - at: 2026-12-29
    by: agent
    action: edit
    note: "re-cite: README 323-325 + tools.ts 763-845 (post-T2/T3 line shifts)"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "align tools.ts citation to the fact-indexed registerReportTools range
      777-845: the drift backend matches citations against scan facts
      (function-level ranges); the doc-comment prefix 763-776 is not
      fact-indexed, so citing 763-845 could never match a fact range."
  - at: 2026-12-29
    by: agent
    action: edit
    note: re-cite tools.ts 777-845 (fact-indexed function range)
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7 T4 re-cite：registerReportTools 範圍 777–845→781–851（v1.7 T2 idempotent guard 註解 +4 行 shift），digest 重算 sha256:9cd986f8…（facts.json 函數級）。單一收斂審計：spwg scan→verify，其余引用全數有效。"
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.8 T7 re-cite：三處引用純行號 shift、digest 全數不變——README.md 323–325→326–328（T6 工具表 +3 行）、src/handlers/tools.ts 781–851→926–996（T3/T5 於函數上方插入 VPC／現金百分位註冊）、src/engine/report_html.ts 177–183→203–209（T4 import＋renderVpcSection +26 行）。全库 74 引用掃描僅此三處失效，其餘 71 引用有效。"
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T5 verify re-cite：src/handlers/tools.ts 926–996→934–1004
      （v2.1 T2 於函數上方插入 rollback 快取失效＋8 行）、純行號 shift、
      digest 9cd986f8… 不變（已驗證 934–1004 內容 digest 相符）。"
---

When bm_report_finalize is called again on an already finalized report, the system shall return the original finalized_at timestamp together with an already_finalized: true flag, and shall not re-stamp finalized_at.
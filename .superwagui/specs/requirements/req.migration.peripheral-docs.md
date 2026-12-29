---
id: req.migration.peripheral-docs
type: requirement
ears: ubiquitous
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 外圍文件更新：spwg 指令與新路徑
sources: []
edges:
  - type: related_to
    to: req.migration.verification-green
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: bound from approved design
      docs/superwagui/specs/2026-12-29-superwagui-spec-migration-design.md
---

README.md 的 wg_* 工作流程敘述（wg_scan／wg_verify_citations／wg_check_drift／writeback／wg_coverage）應改寫為對應 spwg 指令（status／advance／seed／review／verify／coverage）與新 store 路徑；docs/superpowers/{specs,plans}/ 應搬遷至 docs/superwagui/{specs,plans}/；README 與 active 文件不得殘留 wg_* 引用。
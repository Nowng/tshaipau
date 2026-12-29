---
id: bm-req-v11-docs
type: requirement
ears: ubiquitous
status: confirmed
nature: presentation
origin: explicit
confidence: 0.9
title: 文件同步：README 繁中化（移除英文）、skills 英中對照、工具 14→17→22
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
    to: bm-req-prompts
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 6 scope node (docs)"
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 6 scope node (docs)"
  - at: 2026-12-25
    by: agent
    action: note
    note: "Task 6 writeback: commits 27520aa + c1420f7; review Approved 0C/0I/4M"
  - at: 2026-12-25
    by: agent
    action: transition
    note: Task 6 writeback + re-cite plan (amended digest e0b92daa)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 6 writeback confirmed: commits 27520aa + c1420f7; review Approved
      0C/0I/4M; both carry-in rulings fact-checked against source; opencc purity
      clean."
  - at: 2026-12-29
    by: agent
    action: edit
    note: "v1.2 遷移 re-cite：docs/superpowers→docs/superwagui 路徑搬遷（T3）；digest 不變（內容相同）"
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 6/6 packaging researcher）：結論=措辭更新；README 繁中／skills 英中對照成立（443 行、4 份 SKILL.md）；工具數 14→17 過時→22（src/handlers/tools.ts 22 個註冊點、README.md:165-186）"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "sensei 准 2026-12-29（②措辭更新）：標題工具數 14→17 更新為 14→17→22（src/handlers/tools.ts 22 個註冊點、tests/e2e.test.ts:95-99 釘住、README.md:165-186）"
  - at: 2026-12-29
    by: agent
    action: edit
    note: "superwagui 整理 re-cite：plans/2026-12-25-v1.1-polish.md 標頭（line 3）與 Spec 路徑（line 11）superpowers→superwagui 用詞更新；行數不變（1–172），digest 同步更新"
---


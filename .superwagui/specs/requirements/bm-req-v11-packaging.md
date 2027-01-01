---
id: bm-req-v11-packaging
type: requirement
ears: ubiquitous
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: 開源啟動體驗：npx tshaipau bin + Docker（version 1.8.0）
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
  - type: derives_from
    to: bm-con-tech-stack
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 5 scope node (packaging)"
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 5 scope node (packaging)"
  - at: 2026-12-25
    by: agent
    action: note
    note: "Task 5 writeback: commit cca7c35; review Approved 0C/0I/5M (minors
      deferred)"
  - at: 2026-12-25
    by: agent
    action: transition
    note: Task 5 writeback + re-cite plan (amended digest e0b92daa)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 5 writeback confirmed: tshaipau bin + Dockerfile + v1.1.0 bump;
      commit cca7c35; 350/350 green; docker build+smoke OK; review Approved
      0C/0I/5M."
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.2 遷移 re-cite：docs/superpowers→docs/superwagui 路徑搬遷（T3）；digest 不變（內容相同）
  - at: 2026-12-29
    by: agent
    action: note
    note: semantic-compare-2026-12（batch 6/6 packaging researcher）：結論=措辭更新；bin npx
      tshaipau／Dockerfile／.dockerignore 與設計 §5
      一致（package.json:6-8、Dockerfile:1-8）；版本 1.1.0
      過時→1.2.0（package.json:3、docs/superwagui/specs/2026-12-25-v1.2-design.md:46,117）；files:['dist']
      vs 設計 ['dist','README.md'] 功能等價
  - at: 2026-12-29
    by: agent
    action: edit
    note: sensei 准 2026-12-29（②措辭更新）：標題版本 1.1.0 更新為 1.1.0→1.2.0（package.json:3 現行
      1.2.0）
  - at: 2026-12-29
    by: agent
    action: edit
    note: superwagui 整理 re-cite：plans/2026-12-25-v1.1-polish.md 標頭（line 3）與 Spec
      路徑（line 11）superpowers→superwagui 用詞更新；行數不變（1–172），digest 同步更新
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.6 §E 版號（sensei 核准 m02394）：標題版本移轉 1.1.0→1.2.0 更新為
      1.2.0→1.6.0（package.json:3、src/server.ts serverInfo、tests 版號斷言於實作週期同步）
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.6 §E 落地：title 定稿「（version 1.6.0）」（package.json:3、src/server.ts:66
      serverInfo、tests/packaging.test.ts、tests/server.test.ts:34 均已實作同步；commit
      9c3da31）
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.8 binding 修訂（design §4.9）：版號 1.7.0→1.8.0（package.json、src/server.ts
      serverInfo、tests 版號断言、README 工具計數 22→25 與 README.md:139/:196 同步）；bundle
      重建；mcp.json 不动。
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.8 T6 落地（commit 5cf5211）：1.7.0→1.8.0 六處同步（package.json:3、src/server.ts serverInfo、
      tests/packaging.test.ts header＋兩斷言、tests/server.test.ts:34）；README.md:139/:196 工具計數 22→25
      ＋工具表新增 bm_vpc_update_block／bm_vpc_render／bm_cash_percentiles 三條目＋sensitivity 條目補
      seed/base 說明；bin/tshaipau-mcp.mjs bundle 重建（含 1.8.0＋25 工具）；mcp.json 不動；title 已於
      binding 期更新（04aacab）。全 suite 523/523 全綠。
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T4 落地（commit a605854）：1.8.0→2.1.0——package.json:3、
      src/server.ts serverInfo、tests/packaging.test.ts header＋兩斷言、
      tests/server.test.ts:34 handshake 斷言；bin/tshaipau-mcp.mjs bundle
      重建（含 2.1.0）；mcp.json 不動。packaging 16/16；全 suite 30 檔／
      532 全綠。"
  - at: 2027-01-01
    by: reviewer
    action: note
    note: >-
      v2.1 code review（ACP del_myc9oht4_rfwe，diff 10eb334..cf1ac9e）：Ready
      to merge — Yes；Critical 0／Important 0。T4 判定：1.8.0→2.1.0 六處同步、
      bundle 重建含新碼、mcp.json 正確未動。Minor ④（跨檔）：本批 spec md 與
      tests/snapshot.test.ts 檔尾無 newline（既有風格）——非阻塞。
---


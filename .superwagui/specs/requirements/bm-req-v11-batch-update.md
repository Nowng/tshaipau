---
id: bm-req-v11-batch-update
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: bm_canvas_update_block 批次 diffs 寫回（原子回滾）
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
    to: bm-req-tool-canvas-update
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: "v1.1 polish: Task 1 scope node (batch write-back)"
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 1 writeback: implemented applyBatchDiff in
      src/engine/canvas_manager.ts + diffs param in bm_canvas_update_block,
      commit ed5490b; review Approved 0C/0I/8M (all minors fixed/waived); plan
      digest refreshed after plan:83 amendment."
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 1 writeback confirmed: applyBatchDiff + diffs param; commit ed5490b;
      suite green; review Approved 0C/0I/8M."
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.2 遷移 re-cite：docs/superpowers→docs/superwagui 路徑搬遷（T3）；digest 不變（內容相同）
  - at: 2026-12-29
    by: agent
    action: note
    note: semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=無漂移；全部 AC
      成立（src/handlers/tools.ts:815-879）；6 batch tests；註：4002 CanvasNode_NotFound
      與 batch_size>100 guard 未列於規格（非-blocking）
  - at: 2026-12-29
    by: agent
    action: edit
    note: superwagui 整理 re-cite：plans/2026-12-25-v1.1-polish.md 標頭（line 3）與 Spec
      路徑（line 11）superpowers→superwagui 用詞更新；行數不變（1–172），digest 同步更新
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.8 binding 修訂（design §4.6）：批次逐筆套用＋每筆對前一筆套完後狀態完整審計＋任一失敗整批回滾之描述澄清；行為不动（O2
      docs-only，batch_update.test.ts 全綠為驗收）。VPC diffs 分支 mirror
      此語義（bm-req-vpc-canvas）。
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.8 T2 落地（commit d01e642）：O2 文件化——bm_canvas_update_block tool description 補批次語義
      （diffs 依序逐筆套用、每筆對前一 diff 套用後全圖板狀態執行完整審計、任一失敗整批回滾至批次前狀態
      回 4001）；引擎行為零變更（applyBatchDiff 既有語義即如此，batch_update.test.ts 全綠為驗收）。
---

When bm_canvas_update_block is called with batch diffs, the system shall apply diffs sequentially, with each diff audited against the full canvas state after the previous diff is applied; any diff failure shall roll back the entire batch to the pre-batch state and return 4001 (atomic rollback); the tool description shall state this batch semantics (v1.8 O2: description clarification only, behavior unchanged — applyBatchDiff at src/engine/canvas_manager.ts:225-243).
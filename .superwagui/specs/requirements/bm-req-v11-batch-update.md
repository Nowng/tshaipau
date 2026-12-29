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
    digest: sha256:e0b92daaa62f88f174d9ed63062f6b727d370ecfca17e7f2a02cd50d8966bdb2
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
    note: "v1.2 遷移 re-cite：docs/superpowers→docs/superwagui 路徑搬遷（T3）；digest 不變（內容相同）"
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 1/6 canvas researcher）：結論=無漂移；全部 AC 成立（src/handlers/tools.ts:815-879）；6 batch tests；註：4002 CanvasNode_NotFound 與 batch_size>100 guard 未列於規格（非-blocking）"
---


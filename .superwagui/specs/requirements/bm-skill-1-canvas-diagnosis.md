---
id: bm-skill-1-canvas-diagnosis
type: requirement
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: Agent Skill 1：BMC 圖板繪製與現況診斷（階段一）
sources:
  - path: ideas/MCP 專用 Agent Skill 1：商業模式圖板繪製與現況診斷 (BMC Canvas & Diagnosis Skill).md
    startLine: 1
    endLine: 42
    digest: sha256:0c4f578be8b8020b8361ac910c133548ba1c3190b1a833b6ff963175fe4e82c5
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-canvas-create
  - type: related_to
    to: bm-req-tool-canvas-update
  - type: related_to
    to: bm-req-tool-pattern-search
  - type: derives_from
    to: bm-con-integrity-rules
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: Skill 1 SOP delivered via bm_workshop_facilitator
      prompt (描繪現狀 stage) + tools bm_canvas_create/bm_canvas_update_block;
      verified by tests/e2e.test.ts prompts/list + tests/canvas.test.ts.
      2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 4/6 skills researcher）：結論=無漂移；9/9 步驟實現（skills/bm-canvas-diagnosis/SKILL.md）；5 tests 通過（review note『6/6』為過時計數）"
---


---
id: bm-req-vpc-guidance
type: requirement
ears: ubiquitous
status: under_review
nature: presentation
origin: explicit
confidence: 0.9
title: Skill 1 與 facilitator prompt 之 PMF 階段 VPC 引導
sources:
  - path: docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md
    startLine: 109
    endLine: 119
    digest: sha256:b5c27e4b06610b3c01da4222e250bbcb5fc4211af8e11b6942ec354cf46ee386
    certainty: static
edges:
  - type: related_to
    to: bm-skill-1-canvas-diagnosis
  - type: related_to
    to: bm-req-prompts
review:
  - at: 2027-01-01
    by: agent
    action: create
    note: "v2.1 SPEC_BINDING: bound from
      docs/superwagui/specs/2027-01-01-v2.1-review-remediation-design.md §2.3
      (R3+R4)"
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T3 落地（commit f9c2ab9）：prompts.ts FACILITATOR_SOP 階段一新增
      第 3 項——CUSTOMER_SEGMENTS / VALUE_PROPOSITION 描述模糊（PMF 階段）時
      自動切換 VPC 視角（bm_vpc_update_block 填 CUSTOMER_JOBS job_type
      functional/social/emotional 三分類、PAINS、GAINS＋bm_vpc_render 三欄
      SVG value map），收斂後回 BMC 九格寫回；
      skills/bm-canvas-diagnosis/SKILL.md Tools 清單補兩 VPC 工具＋Step 2.5
      PMF 階段條款（含 lazy creation、不受 snapshot/rollback 保護、
      Session_No_Vpc 注意事項）；tests/prompts_ext.test.ts＋1 內容斷言
      （TDD RED→GREEN）6/6。"
  - at: 2027-01-01
    by: agent
    action: note
    note: "v2.1 T5 verify re-cite：SPEC_BINDING 時 digest 誤錄為截斷
      13-hex（b5c27e4b06610），補正為完整值
      b5c27e4b06610b3c01da4222e250bbcb5fc4211af8e11b6942ec354cf46ee386；
      design 文件內容未變、行 range 109–119 不變。"
  - at: 2027-01-01
    by: reviewer
    action: note
    note: >-
      v2.1 code review（ACP del_myc9oht4_rfwe，diff 10eb334..cf1ac9e）：Ready
      to merge — Yes；Critical 0／Important 0。T3 判定：prompt／skill 所有斷言
      與程式碼相符（VPC 七欄、three-column SVG、lazy creation、不受
      snapshot/rollback 保護之 caveat）。
---

The bm-canvas-diagnosis skill and the bm_workshop_facilitator prompt shall, whenever CUSTOMER_SEGMENTS / VALUE_PROPOSITION descriptions are vague, guide the agent into the VPC twin canvas (bm_vpc_update_block seven columns; bm_vpc_render three-column SVG value map), noting VPC lazy creation (first successful writeback only) and that VPC is not protected by snapshot/rollback.
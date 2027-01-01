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
    digest: sha256:b5c27e4b06610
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
---

The bm-canvas-diagnosis skill and the bm_workshop_facilitator prompt shall, whenever CUSTOMER_SEGMENTS / VALUE_PROPOSITION descriptions are vague, guide the agent into the VPC twin canvas (bm_vpc_update_block seven columns; bm_vpc_render three-column SVG value map), noting VPC lazy creation (first successful writeback only) and that VPC is not protected by snapshot/rollback.
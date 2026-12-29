---
id: bm-req-vpc-canvas
type: requirement
ears: event
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_vpc_update_block：Value Proposition Canvas 區塊寫回（lazy
  creation、批次原子回滾、無 strict 跨項審計）
sources:
  - path: docs/superwagui/specs/2026-12-29-v1.8-design.md
    startLine: 107
    endLine: 140
    digest: sha256:a4e6f97f395c68ff2d654d9ba8d56105596e07e5a2f910772424b4105e9b2fb6
    certainty: static
edges:
  - type: derives_from
    to: bm-req-session
  - type: related_to
    to: bm-req-tool-canvas-update
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: v1.8 binding：VPC 主體（design §4.7、§5-1/2/4）；drafts validate-specs exit
      0；sensei 核准 m04432 脉络
---

When bm_vpc_update_block is called against a valid session, the system shall lazily create SessionState.vpc (VpcCanvas = { vpc_id: randomUUID(), session_handle, blocks: Record<VPC_BLOCK_KEY, VpcItem[]>, updated_at }) upon the first successful update, operating on the seven VPC_BLOCK_KEYS (CUSTOMER_JOBS, PAINS, GAINS, CUSTOMER_SEGMENTS, PRODUCTS_SERVICES, PAIN_RELIEVERS, GAIN_CREATORS); the input shall mirror updateBlockInput (session_handle + XOR single-item block_name/action/items vs diffs 1–5) with the VPC block enum and vpcItemSchema (optional job_type functional|social|emotional, CUSTOMER_JOBS semantics only, no cross-field enforcement in v1.8); single-item ops shall mirror updateBlock (REMOVE validates id existence, failure restores + 4001, success touchSession); batch diffs shall mirror applyBatchDiff (sequential application, each diff audited against the post-previous-diff state, any failure rolls back the entire batch + 4001); v1.8 shall apply no strict cross-item audit (structural validation only — reliever→pain, creator→gain, job_type consistency are optional documented semantics); VPC shall not be included in snapshot/rollback protection (documented limitation); unknown/expired session shall return 4003 cause-split (Session_Not_Found / Session_Expired).
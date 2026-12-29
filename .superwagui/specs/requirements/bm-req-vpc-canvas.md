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
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.8 T3 落地（commit 5a22eb1）：SessionState.vpc lazy creation（首次成功寫入建立 VpcCanvas 七區塊、
      沿 session TTL）；bm_vpc_update_block mirror updateBlockInput（VPC 列舉七鍵＋vpcItemSchema job_type
      選填、無跨欄強制）；單筆 mirror updateBlock（REMOVE 驗證 id 存在、失敗 4001 還原、成功 touchSession）、
      批次 mirror applyBatchDiff（逐筆對前一筆套完後狀態審計、任一失敗整批回滾）；無 strict 跨項審計
      （僅結構驗證）；無 BMC canvas 之 session 可操作（requireCanvas=false 路徑）；unknown/expired → 4003
      cause-split；VPC 不纳入 snapshot/rollback（文件化限制）；測試 tests/vpc.test.ts（TDD RED→GREEN）。
  - at: 2026-12-29
    by: reviewer
    action: note
    note: >-
      v1.8 code review（ACP del_my8rqim1_i5fj，diff 04aacab..5cf5211，24 檔 +2406/−86）：
      APPROVE——blocker 0／major 0。七面向全數驗證通過：T1 NRR clamp（golden 手算
      54.03600876626366 精確相符、三處措辭一致、向後相容）、T2 O1/O2 如實、T3 lazy
      creation／原子回滾／4003 cause 分流／契约一致、T4 SVG 契約逐項沿 canvas_svg＋
      純加法結構性保證（report_html.ts spread 插入）、T5 RNG 消耗順序不變＋既有
      sensitivity 測試一條未改＋11 新測試品質佳、T6 版號六處＋bundle 一致、横切
      zod／error-codes 未變／523 tests 實跑全綠／5 spec 抽查 acceptance 全钉住。
      4 Minor follow-up（均非阻斷）：①simulator.ts:71 nrrNote 公式字串未反映 clamp
      （:51-54 註解已文件化）②vpc_svg.ts job_type 前綴為超集行為（設計僅綁
      CUSTOMER_JOBS、註解已文件化）③內嵌引用 monte_carlo.ts:312-319→314-321
      漂移——本 writeback 已修復（design §4.8＋spec 文字＋digest re-cite）
      ④session-v17-nrr.json 歸檔混入 d01e642（housekeeping、無實質影響）。
---

When bm_vpc_update_block is called against a valid session, the system shall lazily create SessionState.vpc (VpcCanvas = { vpc_id: randomUUID(), session_handle, blocks: Record<VPC_BLOCK_KEY, VpcItem[]>, updated_at }) upon the first successful update, operating on the seven VPC_BLOCK_KEYS (CUSTOMER_JOBS, PAINS, GAINS, CUSTOMER_SEGMENTS, PRODUCTS_SERVICES, PAIN_RELIEVERS, GAIN_CREATORS); the input shall mirror updateBlockInput (session_handle + XOR single-item block_name/action/items vs diffs 1–5) with the VPC block enum and vpcItemSchema (optional job_type functional|social|emotional, CUSTOMER_JOBS semantics only, no cross-field enforcement in v1.8); single-item ops shall mirror updateBlock (REMOVE validates id existence, failure restores + 4001, success touchSession); batch diffs shall mirror applyBatchDiff (sequential application, each diff audited against the post-previous-diff state, any failure rolls back the entire batch + 4001); v1.8 shall apply no strict cross-item audit (structural validation only — reliever→pain, creator→gain, job_type consistency are optional documented semantics); VPC shall not be included in snapshot/rollback protection (documented limitation); unknown/expired session shall return 4003 cause-split (Session_Not_Found / Session_Expired).
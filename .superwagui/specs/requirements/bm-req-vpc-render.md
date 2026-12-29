---
id: bm-req-vpc-render
type: requirement
ears: event
status: under_review
nature: technical
origin: explicit
confidence: 0.9
title: 工具 bm_vpc_render：Value Proposition Canvas 三欄 SVG 渲染與 HTML 報告純加法整合
sources:
  - path: docs/superwagui/specs/2026-12-29-v1.8-design.md
    startLine: 107
    endLine: 140
    digest: sha256:a4e6f97f395c68ff2d654d9ba8d56105596e07e5a2f910772424b4105e9b2fb6
    certainty: static
edges:
  - type: related_to
    to: bm-req-vpc-canvas
  - type: related_to
    to: bm-req-v11-canvas-svg
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: v1.8 binding：VPC SVG＋report 整合（design §4.7）；4003 Session_No_Vpc cause 同步修
      bm-req-error-message-semantics
---

When bm_vpc_render is called on a session that has a VPC, the system shall return { status, svg, block_counts } mirroring bm_canvas_render, rendering a three-column SVG via a new pure function in src/engine/vpc_svg.ts (mirroring the canvas_svg.ts contract: escapeXml, colors #eeeeee/#d4edda/#f5f5f5, max 6 items per block plus '⋯ 共 N 項'; left column value map PRODUCTS_SERVICES/PAIN_RELIEVERS/GAIN_CREATORS top-to-bottom, middle column customer side CUSTOMER_JOBS/PAINS/GAINS with optional 【功能】/【社交】/【情感】 prefixes when job_type present, right column CUSTOMER_SEGMENTS as a single tall block; pixel details deferred to builder per design §6); generateReportHtml shall appenditively add a VPC block (embedding renderVpcSvg, escapeHtml contract unchanged) after the BMC block only when session.vpc exists — acceptance is pure-additive structural assertions (no byte-level golden; a no-VPC session report shall contain no VPC block markers); bm_vpc_render on a session without VPC shall return 4003 with cause Session_No_Vpc.
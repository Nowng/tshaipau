---
id: bm-req-v12-fundraising-waterline
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: bm_simulation_run
  動態融資預警參數（fundraising_threshold_mode／fundraising_warning_months，v1.2）
sources:
  - path: docs/superwagui/specs/2026-12-25-v1.2-design.md
    startLine: 16
    endLine: 16
    digest: sha256:2c760ea80337b764acfc6a410767b11aea996f09cb7150b0de5ad25ee955162e
    certainty: static
  - path: docs/superwagui/specs/2026-12-25-v1.2-design.md
    startLine: 34
    endLine: 34
    digest: sha256:4a3bb78855036389630447f433caa1f9dfa579a8bed116ab512e41ee44f1a8d5
    certainty: static
  - path: docs/superwagui/specs/2026-12-25-v1.2-design.md
    startLine: 52
    endLine: 61
    digest: sha256:651b215f4b758e196745013d4f9f2590e28cff24294ef5462a7b1d46b5f22461
    certainty: static
edges:
  - type: derives_from
    to: bm-req-v11-fundraising
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: v1.6 SPEC_BINDING：依 v1.6 design §C.2 補節（sensei 核准 m02394）；涵蓋 v1.2
      時期已合併之動態水位（commit 7f6b310）；status under_review，cycle 末驗證後 transition
      confirmed
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: sensei
    action: transition
    note: v1.6 §C.2 spec 补齐（sensei 准 m00637；实作已落地于 v1.2 cycle，本节点为追认）
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7-nrr 證據結案（③實作）：commit 7f6b310（fundraising_threshold_mode＋fundraising_warning_months 引數化：monte_carlo.ts+37、bm_schemas.ts+11、tests/fundraising.test.ts 121+）；src/engine/monte_carlo.ts 行號已於 v1.7 T1 shift（以 runSimulation 函數級為準）；預設向後相容守衛釘住"
---

當使用者以融資預警參數呼叫 bm_simulation_run 時，系統應支援兩個可選參數：fundraising_threshold_mode（'fixed_opex' 預設／'total_outflow'）與 fundraising_warning_months（預設 3、整數 ≥1）。total_outflow 模式下預警水位＝當月固定 OPEX＋獲客支出（CAC×當月新增客戶）。預警掃描自 t=1（第 1 個月末）起算——v1.2-design §4 決策：以現行引擎為準、維持 t=1 起算語義。向後相容：不傳參數時行為與 v1.1 完全相同（fixed_opex×3 個月儲備）。實作：src/engine/monte_carlo.ts:169（mode 預設）、:187-188（total_outflow 水位）、src/handlers/tools.ts:559（工具描述）、src/schema/bm_schemas.ts:247,262（schema）；commit 7f6b310。相關：bm-req-v11-fundraising（v1.1 固定 3 個月儲備，42f790d）。
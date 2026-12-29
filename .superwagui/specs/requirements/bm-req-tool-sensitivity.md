---
id: bm-req-tool-sensitivity
type: requirement
ears: event
status: confirmed
nature: technical
origin: inferred
confidence: 0.8
title: 工具 bm_sensitivity_analysis：蒙地卡羅與龍捲風敏感度分析
sources:
  - path: ideas/MCP 專用 Agent Skill 4：動態財務模擬與風險驗證 (Financial Simulation & Validation
      Skill).md
    startLine: 17
    endLine: 20
    digest: sha256:ad0222b7dbf90286727c05b791eda220a5380cf048a7b1615fe91f77eaeb1cb0
    certainty: static
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 233
    endLine: 249
    digest: sha256:a84f8023ffb7af526648952e122ce777a5a28fc14817fc01a1e9e65cda4d41b3
    certainty: static
edges:
  - type: derives_from
    to: bm-dd-simulation-tools
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from alignment phase (decision A)
  - at: 2026-12-25
    by: agent
    action: create
    note: "alignment decision A: add 3 simulation tools (Skill 4)"
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix skill4 digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix skill4 digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest (per-line trimEnd algorithm)
  - at: 2026-12-25
    by: agent
    action: edit
    note: fix range digest (per-line trimEnd algorithm)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: bm_sensitivity_analysis (Monte Carlo + tornado) in
      src/engine/monte_carlo.ts sensitivityAnalysis(); verified by
      tests/simulation.test.ts. Note M-9b-2: tool description does not yet
      mention launch-cohort deduction (non-blocking carry-over). 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: semantic-compare-2026-12（batch 2/6 simulation/finance/report
      researcher）：結論=無漂移；1000 trials 預設（monte_carlo.ts:302；schema max
      100000、tools.ts:585）；insolvency_risk_pct=insolventTrials/trials×100（任月
      cash<0 即 insolvent）、結果形状 {trials, insolvency_risk_pct, percentiles
      p10/p50/p90, tornado} :246-252；seeded PRNG mulberry32 :265；tornado=3 點掃描
      lo/mid/hi、outcome=末月現金、impact_range=max−min(:240-244,:302+)；DEFAULT_BASE
      arpu 100/opex 25000/cash 100000/36 月 :255-260；0<lo<hi 且
      cac+churn  Required→-32602；M-9b-2 carryover（描述未提 launch cohort
      deduction）仍準確描述現狀（sampleSimulation :292 不傳 initial_customers、runSimulation
      內部套用 30% 扣除）、open by design 非阻塞
  - at: 2026-12-29
    by: agent
    action: note
    note: sensei 准 2026-12-29（③.5 Item 2→(a) 關閉 M-9b-2）：src/handlers/tools.ts:586
      描述已補 launch cohort 30% 扣款說明（引擎先按期初現金 30% 投入 launch cohort 獲客並自現金扣除、t=0
      實際可用約 70000、破產風險與 tornado 以此基線計算；行數不變、tools.ts:585
      引用仍有效）；無測試影響（無測試斷言描述文字；扣款行為由 tests/fundraising.test.ts:81-105 釘住）；本條取代上方
      2026-12-29 note『仍準確描述現狀…open by design』之表述（描述已更新）
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.8 binding 修訂（design §4.8）：sensitivityInput 加 optional seed/base
      pass-through（bm_schemas.ts:284-290、handler tools.ts:617-627）；引擎签名已收
      seed/base（builder 核對後接線、零引擎改動）；向後相容：不給 seed/base 時行為恒等。
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.8 T5 落地（commit 6cc00dd）：seed/base 曝露——sensitivityInput 加 optional seed（int）＋base
      （SensitivityBaseParams 形状）、handler pass-through、描述兩段同步（「不可由調用方設定」→「預設為
      引擎常量」＋base/seed 曝露說明）；sensitivityAnalysis 重構共用 runTrialSweep helper（rng 消耗順序
      不變→seeded 輸出位元恆等）；不給 seed/base 時行為恆等——既有測試一條未改＋新增 3 它釘住
      （pass-through 確定性／base override 生效／不給時恆等）。
---

When bm_sensitivity_analysis is called, the system shall run Monte Carlo simulation (mulberry32 seeded PRNG, default 1000 trials, insolvency_risk_pct = insolventTrials/trials×100, percentiles p10/p50/p90, 3-point tornado scan lo/mid/hi) with launch-cohort 30% deduction applied within runSimulation as documented in the tool description; v1.8 adds optional explicit seed (int) and base (SensitivityBaseParams shape: arpu/opex/cash/months baseline) parameters to sensitivityInput, passed through from handler to the existing engine signature (zero engine change); backwards-compatible: behavior identical when seed/base are not given.
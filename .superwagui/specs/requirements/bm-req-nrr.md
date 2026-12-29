---
id: bm-req-nrr
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: 當執行財務模擬時，系統應計算淨收益留存率 NRR＝max(0, 1＋擴充率−降級率−流失率)^window×100%（負基數 clamp 至
  0），verdict 下緣 ≥110%、健康帶 110–120%（bm_financial_simulator 與 bm_simulation_run
  同源公式）
sources:
  - path: ideas/MCP 專用商業模式財務機制、指標與創投審查規範 (Financial Models, Metrics & VC
      Evaluation).md
    startLine: 42
    endLine: 44
    digest: sha256:768d9f1038b5b243fe88007d7a183ca436bab693aa4fc29811ec7647604d8bad
    certainty: static
  - path: docs/superwagui/specs/2026-12-29-v1.7-nrr-design.md
    startLine: 19
    endLine: 64
    digest: sha256:57462aea8e454d96f64e5f92fc20a4e636ff53650401277d239535db30e48540
    certainty: static
edges:
  - type: derives_from
    to: bm-con-financial-benchmarks
review:
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: agent
    action: transition
  - at: 2026-12-29
    by: reviewer
    action: note
    note: v1.7-nrr code review（ACP del_my8mheiw_0xaq，diff df6c184..3732f80）：
      APPROVE。公式／雙挂载／向後相容（預設 exp=contr=0 時 mrr＝active×arpu 與 v1.6.1
      恒等）／prevActive 捕獲時機（月初更新前，無 off-by-one）／schema 與 handler
      映射完整性（bm_simulation_run 用 rest-spread 自動帶入）／spec 一致性／ 版號 1.7.0 六處＋bundle
      一致性全數驗證通過；tsc --noEmit exit 0、471/471 tests passed。0 Critical／0
      Important。5 個 Minor 為 follow-up 候選（非 merge blocker）： M1 NRR 公式無負基數
      clamp（churn=1,contr=1,exp=0→base=-1；偶數 window 輸出 +100%
      假正向留存；影響僅報告層，benchmarks_met.nrr 兩邊皆 false，無崩潰）； M2 設計文件「months<12 時 notes
      標記縮短窗口」行未實作（runSimulation 無 notes 通道，改以 tool description 承載；設計文件本身被本節點
      source 引用钉住，修復留 follow-up 輪）；M3 src/engine/simulator.ts:66 註解措辭（110–120%
      應為「健康帶」 而非「健康區間下緣」）；M4 測試小缺口（simulation 挂载未測 expansion>1 拒絕；
      向後相容測試為顯式零比較而非 v1.6.1 基線比較）；M5 cycle brief 宣稱 5 處斷言 更新、diff 實為 4
      處（非程式碼問題）。
  - at: 2026-12-29
    by: agent
    action: edit
    note: v1.8 binding 修訂（sensei 核准 m04432）：M1 公式基數 clamp 至 0（design
      §4.1、§5-6——病理輸入→NRR 0%，不拒收不報錯）；M3 措辭——健康帶 110–120%、≥110% 為 verdict
      下緣（simulator.ts:43,68 與 tools.ts:551 註解/描述實作週期同步）；M4 測試補丁屬實作週期。title 同步更新。
  - at: 2026-12-29
    by: agent
    action: note
    note: v1.8 T1 落地（commit d01e642）：computeNrrPct base clamp max(0, 1+exp−contr−churn)——病理輸入
      →nrr_pct 0%（不拒收不報錯）、base ≥ 0 時與 v1.7 恆等（src/engine/simulator.ts）；M3 措辭三處同步
      （NRR_HEALTHY_PCT 註解、nrrNote、bm_financial_simulator 描述改「健康帶 110–120%（verdict 下緣
      ≥110%）」）；M4 測試補丁（runSimulation clamp ×3＋golden 54.03600876626366、financialSimulator
      clamp＋golden、schema contr>1 → -32602）。M2 短窗口標記維持 follow-up（設計裁示：以 tool
      description 承載）。
---

When a financial simulation is requested (bm_financial_simulator or bm_simulation_run), the system shall compute nrr_pct = max(0, 1 + monthly_expansion_rate − monthly_contraction_rate − monthly_churn_rate)^window × 100 with window = min(12, months), using one shared rate-based formula (computeNrrPct); pathological inputs (1 + expansion − contraction − churn < 0) shall clamp the base to 0, yielding nrr_pct = 0 (v1.8 M1: no rejection, no error); both new rate parameters shall be optional in [0,1] defaulting to 0 (backwards-compatible with v1.6.1 dynamics); bm_simulation_run shall additionally flag benchmarks_met.nrr when nrr_pct ≥ 110 — per source the healthy band is 110–120% and ≥110% is the verdict lower bound (v1.8 M3 wording) — while the HEALTHY/CAUTION verdict logic shall remain unchanged; bm_financial_simulator shall return nrr_pct = null on the INSUFFICIENT_DATA path.
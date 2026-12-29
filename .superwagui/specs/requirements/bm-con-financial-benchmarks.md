---
id: bm-con-financial-benchmarks
type: constraint
ears: event
status: confirmed
nature: business
origin: explicit
confidence: 0.9
title: 財務健康度基準與公式
sources:
  - path: ideas/MCP 專用商業模式財務機制、指標與創投審查規範 (Financial Models, Metrics & VC
      Evaluation).md
    startLine: 20
    endLine: 44
    digest: sha256:b8e93f435cfaa36c9494243729565d6f8fe6f7a55c1912cd91fe3ac915320360
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: agent
    action: transition
    note: "Task 10 writeback: benchmark thresholds/formulas implemented in
      src/engine/simulator.ts + src/engine/monte_carlo.ts; verified by
      tests/simulator.test.ts + tests/simulation.test.ts. 2026-12-25."
  - at: 2026-12-29
    by: agent
    action: note
    note: semantic-compare-2026-12（batch 2/6 simulation/finance/report
      researcher）：結論=無漂移；所有主張公式/閾值已實作：LTV=ARPU×GM%/churn、Payback=CAC/(ARPU×GM%)（src/engine/simulator.ts:29-33）；LTV/CAC≥3.0
      healthy / <1.0 unhealthy(:73-79)；HEALTHY 需 payback<12 個月(:81-87)；GM=1.0
      假設文件化(:28-33、tests/simulator.test.ts:28-29 asserted)；monte_carlo.ts
      消費相同常數（tools.ts:558 echo LTV/CAC≥3.0+payback<12）；source digest [20-44]
      intact；觀察（非漂移）：source 另定義 NRR（≥110-120% healthy）何處實作（grep NRR/net_revenue
      零命中）——spec 未主張 NRR 故無_false_；若惯例應涵蓋整個 source 範圍、應將節點 scope 至 §二.1-3 或記 NRR
      deferred
  - at: 2026-12-29
    by: agent
    action: note
    note: NRR follow-up（v1.6 §C.3，sensei 核准 m02394）：NRR（net revenue retention）為
      v1.0.0 Spec 基準段所定義（healthy ≥110–120%），但全 codebase 無實作（grep NRR/net_revenue
      零命中）；本節點未主張 NRR 故無 false claim。決策：記 deferred；復活路徑＝未來 cycle 新節點＋實作。
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7-nrr deferred 解除：NRR 已實作（新節點 bm-req-nrr、commit a2b719a）——computeNrrPct 單公式雙挂载：bm_financial_simulator nrr_pct；bm_simulation_run nrr_pct＋benchmarks_met.nrr（健康帶 ≥110，per source（ideas 檔 :42-44）之 110–120%）。復活路徑達成；本節點其餘主張（LTV/CAC≥3.0、payback<12 個月）unchanged。"
---


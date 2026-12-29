---
id: bm-dd-arr-mrr-lost-feature
type: design-decision
ears: optional
status: confirmed
nature: technical
origin: explicit
confidence: 0.95
title: ARR/MRR lost-feature 立案（bm_simulation_run 輸出無 ARR/MRR；決策：立案、不實作）
sources:
  - path: docs/superwagui/specs/2026-12-29-v1.6-transport-pi-design.md
    startLine: 29
    endLine: 33
    digest: sha256:7d1bc5490175d696a7a0c2ef0517d907bfb8520543a05b7bb84e7c53a441df3b
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-financial
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: v1.6 SPEC_BINDING：依 v1.6 design §B 立案（sensei 拍板 option b：lost feature
      立案、不實作）；status under_review，cycle 末驗證後 transition confirmed
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: sensei
    action: transition
    note: v1.6 §B 立案节点（sensei 拍板 b：立案、不实作；design
      2026-12-29-v1.6-transport-pi-design.md §B）
---

決策記錄（v1.6 design §B；sensei 拍板：立案、不實作）：v1.0.0 Spec（L233-249）主張 bm_simulation_run 輸出含 ARR/MRR 計算；現行實作 SimulatorResult={ltv, ltv_cac_ratio, payback_months, verdict, notes}（src/engine/simulator.ts:21-27）無此二欄；MRR 僅存在於引擎內部（src/engine/monte_carlo.ts，mrr=active×arpu）；ARR 全 codebase 無計算處；工具描述（src/handlers/tools.ts:515-517）已不再宣傳 ARR/MRR。決策：lost feature 立案、不實作；復活路徑＝未來 new requirement 節點＋實作週期。相關：bm-req-tool-financial（review entry 已記）。
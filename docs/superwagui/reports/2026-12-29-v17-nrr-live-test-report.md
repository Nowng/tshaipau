# v1.7.0 NRR 端對端實機測試報告 — GPU 出租、交換商店

日期：2026-12-29
測試方式：直接 spawn 已 commit 的 bundle（`node bin/tshaipau-mcp.mjs`，stdio JSON-RPC），
測試脚本 `/tmp/gpu-nrr-live.mjs`（harness，不入 repo）。
前置：v1.7-nrr cycle pipeline DONE（commit `1e43980`）、reviewer APPROVE（Minor M1–M5 見 review note）。

## 情境

虛擬事業「GPU 出租、交換商店」（訂閱制算力出租＋交換成交手續費）：

- 圖板：CUSTOMER_SEGMENTS（AI 新創／個人研究者、加密礦工／渲染農場）、CHANNELS、COST_STRUCTURE、
  VALUE_PROPOSITION（逐條 link→CS）、REVENUE_STREAMS（訂閱月費＋交換手續費）。
- 財務參數：cac=1200、arpu=2500、churn=0.05、exp=0.08、contr=0.02、fixed_opex=800000、
  starting_cash=5,000,000、initial_customers=200、months=12。

## 結果：16/16 PASS

| # | 檢查 | 實測 |
|---|------|------|
| 1 | handshake serverInfo.version | `{"name":"tshaipau","version":"1.7.0"}` ✓ |
| 2 | bm_canvas_create → session_handle | `bmsess_e3a65b2d-…` ✓ |
| 3 | update_block 第一批（CS+CHANNELS+COST） | status=UPDATED ✓ |
| 4 | 第一批回應含 CS item ids | 2 筆（供 VP link）✓ |
| 5 | update_block 第二批（VP linked + RS） | status=UPDATED ✓ |
| 6 | bm_hypothesis_matrix ≥3 假設 | riskiest_assumptions=4 ✓ |
| 7 | financial_simulator nrr_pct（健康） | 112.68250301319698 ≈ 手算 1.01¹²×100=112.6825 ✓ |
| 8 | financial_simulator verdict | HEALTHY（ltv_cac=41.67）✓ |
| 9 | financial_simulator 無 rates（向後相容） | 54.03600876626366 ≈ 0.95¹²×100=54.0360 ✓ |
| 10 | simulation_run nrr_pct（跨挂载一致） | 112.68250301319698（與 #7 完全相同）✓ |
| 11 | unit_economics.benchmarks_met.nrr（健康） | `{"ltv_cac":true,"payback":true,"nrr":true}` ✓ |
| 12 | simulation_run 衰退案例（churn .10/exp .03/contr .02） | 32.24754874 ≈ 0.91¹²×100=32.2475 ✓ |
| 13 | 衰退案例 benchmarks_met.nrr | false ✓ |
| 14 | simulation_run 無 rates（向後相容） | 54.03600876626366 ✓ |
| 15 | simulation_run 帶 session_handle＋rates | status=SUCCESS、nrr 一致 ✓ |
| 16 | expansion=1.5 邊界拒絕 | JSON-RPC error −32602（too_big, path=monthly_expansion_rate）✓ |

## 觀察（非產品 bug，供 follow-up 考慮）

- **O1 — initial_value_proposition 的可用性陷阱**：create 時帶 `initial_value_proposition` 會種入一條
  無 `link_to_block_id` 的 VP；strict Rule 1 使後續**任何** update_block 都 4001
  （`tests/e2e.test.ts:120` 已註明此已知行為）。工具 description 未提醒 MCP client 這一點，
  第一版實機脚本即踩中。改善候選：description 加註、或 seed VP 自動免審／拒绝 seeding。
- **O2 — 批次寫回的中間態語義**：batch diffs 逐筆套用、每筆各自全圖板審計，因此批次內順序必須讓
  每個中間態都通過三條完整性規則；且 VP→CS link 需兩輪（id 由 server 於 ADD 時指派，無法同輪引用）。
  此為設計正確行為（原子性＋strict audit），但對 agent 使用者不直覺，可考慮在 tool description 補充。
- **O3 — 回應形狀**：`benchmarks_met` 巢於 `unit_economics` 底下（腳本第一版猜測頂層欄位而誤報 FAIL）。

## 結論

v1.7.0（bm-req-nrr）在真實 MCP stdio 路徑下行為與 spec／手算完全一致：
- NRR 公式两挂载点数值完全一致（跨挂载防漂移达成）。
- 向後相容恒等式（無 rates → (1−churn)¹²×100）維持 v1.6.1 行為。
- 健康帶判定（≥110%）與衰退案例方向正確。
- schema 邊界（0..1）正確拒絕、version 1.7.0 正確曝光。

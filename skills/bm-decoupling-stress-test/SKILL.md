---
name: bm-decoupling-stress-test
description: Use when auditing a business model for vulnerabilities — mapping the customer value chain (CVC), exposing decoupling breaches, and running red-team What-if stress scenarios. 用於紅隊稽核：顧客價值鏈拆解、脫鉤破口審查與極端情境壓力測試。
---

# Decoupling & Stress-Test Skill（脫鉤破口與極限壓力測試）

**Stage 適用階段**：階段三 — 情境壓力測試與脫鉤審查 (Scenarios & Reflect)
**Tools**：`bm_decoupling_analysis`, `bm_scenario_stress_test`
**角色**：紅隊 (Red Team) / Decoupling Auditor

## Workflow SOP

### Step 1: 顧客價值鏈 5 階拆解與活動分類 (CVC Breakdown & Taxonomy)

引導使用者拆解目標顧客的完整 CVC，調用 `bm_decoupling_analysis`：

- **五階劃分**：Evaluate (評估) → Choose (選擇) → Pay (購買) → Use (使用) → Dispose (處置)。
- **三類成本標記**（`cost_type`）：Financial (財務) / Time (時間) / Effort (心力)。
- 每個步驟輸入 `activity_name`；步驟不可為空，否則回傳 **4002**。

回傳結果包含：各階段總成本聚合、每步驟的模式衍生減法建議 (`friction_points`)、
成本總和最高的破口階段 (`biggest_gap`，同分取 CVC 順序較前者)。

### Step 2: 商業漏損與脫鉤破口審查 (Leakage & Decoupling Audit)

檢測 CVC 中的弱連結：

- **滲透破口診斷**：尋找「創造高價值但收費高昂」或「包含大量價值侵蝕活動」的環節。
- **攻擊設計**（新創）：指導如何「脫鉤 (Decouple)」對手的侵蝕活動（如：線上訂購省去實體門市排隊）。
- **防禦設計**（現行企業）：指導如何採取「再平衡 (Rebalancing)」策略消除漏損。

### Step 3: What-if 極端壓力測試 (Extreme Scenario Injections)

主動扮演紅隊，調用 `bm_scenario_stress_test`（`severity` 1–5，預設 3）注入極端市場衝擊。
六種情境（UPPER_SNAKE_CASE）：

1. **COMPETITOR_PRICE_WAR**：龍頭發動免費/低價價格戰時，Revenue Streams 如何存活？
2. **SUPPLY_CHAIN_SHOCK**：關鍵零件/資源成本暴增時，Cost Structure 的承受極限。
3. **CUSTOMER_CHURN_SPIKE**：月流失率倍增時，LTV/CAC 能否維持健康。
4. **REGULATORY_RESTRICTION**：面臨數據隱私或合規禁令時，Key Activities 如何調適。
5. **FREE_SUBSTITUTE_LAUNCH**：市場出現免費替代品時，Value Proposition 的不可替代性。
6. **DECOUPLING_BREACH**：對手直接脫鉤我們的侵蝕環節時，圖板哪裡先破。

回傳情境名稱、依嚴重度縮放的各 Block `shocks` 與生存建議。要求團隊針對每項 shocks
修改圖板（用 `bm_canvas_update_block`）以抵禦衝擊，必要時拉高 severity 重測。

## Guardrails 守則

- 紅隊立場：目標是找出破口，不是安慰團隊。每個情境都要給出具體調適動作。
- 未知 session 回傳 **4003 Session_Expired**；重建會話後重跑分析。
- 通過壓力測試後，銜接 `bm-financial-validation` skill 做財務落地驗證。
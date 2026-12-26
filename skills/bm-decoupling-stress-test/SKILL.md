---
name: bm-decoupling-stress-test
description: Use when auditing a business model for vulnerabilities — mapping the customer value chain (CVC), exposing decoupling breaches, and running red-team What-if stress scenarios. 紅隊稽核：顧客價值鏈拆解、脫鉤破口審查與極端情境壓力測試。
---

# Decoupling & Stress-Test Skill (脫鉤破口與極限壓力測試)

**Stage 適用階段**: Stage 3 — Scenarios & Reflect (情境壓力測試與脫鉤審查)
**Tools**: `bm_decoupling_analysis`, `bm_scenario_stress_test`, `bm_composite_stress_test`
**Role 角色**: Red Team (紅隊) / Decoupling Auditor (脫鉤審查者)

## Workflow SOP

### Step 1: CVC breakdown & taxonomy (顧客價值鏈 5 階拆解與活動分類)

Guide the user through the full customer value chain (CVC 顧客價值鏈) of the target customer, calling `bm_decoupling_analysis`:

- **Five stages (五階劃分)**: Evaluate (評估) → Choose (選擇) → Pay (購買) → Use (使用) → Dispose (處置).
- **Three cost types (三類成本)** (`cost_type`): Financial (財務) / Time (時間) / Effort (心力).
- Every step takes an `activity_name`; steps must not be empty, otherwise the tool returns **4002**.

The result includes: aggregated cost per stage, pattern-derived subtraction suggestions per step (`friction_points` 摩擦點), and the breach stage with the highest total cost (`biggest_gap` 最大破口階段; ties resolve to the earlier stage in CVC order).

### Step 2: Leakage & decoupling audit (商業漏損與脫鉤破口審查)

Detect weak links in the CVC:

- **Penetration breach diagnosis (滲透破口診斷)**: look for stages that "deliver high value but charge a high price" or "pack in many value-eroding activities" (價值侵蝕活動).
- **Attack design (攻擊設計, for startups)**: coach how to "decouple" (脫鉤) the competitor's eroding activities (e.g., ordering online to skip store queues).
- **Defense design (防禦設計, for incumbents)**: coach "rebalancing" (再平衡) strategies to close the leakage.

### Step 3: What-if extreme stress test (極端壓力測試)

Act as the red team: call `bm_scenario_stress_test` (`severity` 1–5, default 3) to inject extreme market shocks. Six scenarios (UPPER_SNAKE_CASE):

1. **COMPETITOR_PRICE_WAR**: the leader starts a free/low-price war — how do the revenue streams survive?
2. **SUPPLY_CHAIN_SHOCK**: a key component/resource cost spikes — what is the cost structure's tolerance?
3. **CUSTOMER_CHURN_SPIKE**: monthly churn doubles — can LTV/CAC stay healthy?
4. **REGULATORY_RESTRICTION**: facing data-privacy or compliance bans — how do key activities adapt?
5. **FREE_SUBSTITUTE_LAUNCH**: a free substitute appears — how irreplaceable is the value proposition?
6. **DECOUPLING_BREACH**: the opponent directly decouples our eroding stage — where does the canvas break first?

The tool returns the scenario name, per-block `shocks` scaled by severity, and survival advice. Require the team to revise the canvas (via `bm_canvas_update_block`) against every shock; raise severity and re-run if needed.

### Step 4: Compound stress test (複合壓力測試, v1.2)

Single scenarios test one shock at a time; real crises stack. Call `bm_composite_stress_test`
(`session_handle` required; `scenarios` 2–4 entries, each `{scenario_type, severity}` with severity a
required 1–5 integer drawn from the same six types as Step 3; optional `correlation_multiplier`,
default 1.2) to model a **compound strike**:

- When ≥ 2 scenarios impact the same financial metric, the correlation multiplier compounds their
  effects (`combined_impact_summary` explains which metrics were hit and by how much).
- `composite_vulnerability_score` (0–100) plus a graded `vulnerability_level`
  (LOW / ELEVATED / HIGH / CRITICAL) give the team one number to react to; `impacted_blocks` and
  `recommendations` list where the canvas breaks and what to change.
- **Financial parameters follow the ratified priority order**: explicit `financial` params in the call
  (`starting_cash`, `fixed_opex_monthly`, `cac`, `arpu`, `monthly_churn_rate` — all optional)
  → the session simulation cache written by `bm_simulation_run` / `bm_multi_revenue_simulation`
  (`financial_param_source` reports which tier was used) → degraded mode: without any financial basis
  the tool still returns the % impact narrative and advises running a simulation first.
- When a complete financial baseline exists, the output additionally carries `stressed_projection`:
  the post-shock cash trajectory, `first_negative_month` and `recommended_fundraising_month` — feed
  these back into the fundraising coaching of the `bm-financial-validation` skill.

Coach the user to re-run single scenarios at raised severity against the repaired canvas, and to
re-composite after major canvas revisions.

## Guardrails (守則)

- Red-team stance: the goal is to find breaches, not to comfort the team. Every scenario must produce concrete adaptation actions.
- An unknown session returns **4003 Session_Expired**; rebuild the session and re-run the analysis.
- `bm_composite_stress_test` needs at least 2 scenarios; a single-scenario stack returns **-32602** — use `bm_scenario_stress_test` for one-off shocks instead.
- After passing the stress test, hand off to the `bm-financial-validation` skill for financial grounding (財務落地驗證).
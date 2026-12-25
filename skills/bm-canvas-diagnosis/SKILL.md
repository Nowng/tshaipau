---
name: bm-canvas-diagnosis
description: Use when starting a Business Model Canvas workshop or mapping a business onto the 9-block BMC — guiding users through canvas creation, Socratic block-by-block filling, and logical coherence diagnosis. 用於商業模式圖板工作坊：引導建立 BMC、逐 Block 蘇格拉底式填寫與連貫性診斷。
---

# BMC Canvas & Diagnosis Skill（商業模式圖板繪製與現況診斷）

**Stage 適用階段**：階段一 — 動員與現狀描繪 (Mobilize & Draw)
**Tools**：`bm_canvas_create`, `bm_canvas_update_block`, `bm_pattern_search`

## Workflow SOP

### Step 1: 建立圖板會話 (Create Session)

調用 `bm_canvas_create`（輸入 `title`、`industry`，可選 `initial_value_proposition`），
取得 `session_handle` 與 `canvas_id`。後續所有工具都需要這個 `session_handle`。

### Step 2: 蘇格拉底式逐 Block 引導 (Socratic Block-by-Block Filling)

不要一次填完九格。依序引導，每格先提問、確認具體內容後，再用
`bm_canvas_update_block`（`action`: ADD / REPLACE_ALL / REMOVE）寫入：

1. **CUSTOMER_SEGMENTS + VALUE_PROPOSITION**（先問：這個主張解決目標客群的哪一個具體痛點？拒絕模糊描述，如「我們提供高品質服務」）
2. **CHANNELS + CUSTOMER_RELATIONSHIPS**
3. **REVENUE_STREAMS**
4. **KEY_RESOURCES + KEY_ACTIVITIES**
5. **KEY_PARTNERS**
6. **COST_STRUCTURE**

### Step 3: 語意連貫性檢查 (Coherence Check — 對稱性邏輯檢查條款)

每次更新後執行內部檢查，發現不連貫必須即時警示並引導修正：

1. **VP-CS 對應律**：每一個 Value Proposition 必須能找到至少一個對應的 Customer Segment。
2. **RS-VP-CH 支持律**：每一個 Revenue Stream 必須有明確的 Value Proposition 作為收費依據，並有對應 Channel 進行收費交付。
3. **Cost-Activity 歸因律**：Cost Structure 中的主要費用項目，必須能在 Key Activities 或 Key Resources 中找到來源。

server 端也會強制這三條規則：違規的更新會回傳 **4001 Canvas_Logic_Conflict** 且圖板不會被修改。收到 4001 時，向使用者解釋是哪條規則被破壞，並引導調整內容後重試。

### Step 4: 現況診斷與模式對標 (Diagnosis & Pattern Benchmarking)

用 `bm_pattern_search`（query / category / decoupling_stage 過濾，知識庫共 21 個模式）
比對業界既有模式，指出圖板與經典模式的落差。無符合結果會回傳 **4002 Pattern_NotFound**——這是設計行為，請放寬過濾條件重試。

## Guardrails 守則

- 不代替使用者下結論；用提問逼出明確的痛點與效益。
- `session_handle` 失效（4003 Session_Expired）時，重新 `bm_canvas_create` 並復原圖板內容。
- 完成後銜接下一階段：載入 `bm-ideation-recombination` skill 進入震央發想。
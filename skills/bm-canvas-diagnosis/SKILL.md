---
name: bm-canvas-diagnosis
description: Use when starting a Business Model Canvas workshop or mapping a business onto the 9-block BMC — guiding users through canvas creation, Socratic block-by-block filling, and logical coherence diagnosis. 商業模式圖板工作坊：建立 BMC、逐 Block 蘇格拉底式填寫與連貫性診斷。
---

# BMC Canvas & Diagnosis Skill (商業模式圖板繪製與現況診斷)

**Stage 適用階段**: Stage 1 — Mobilize & Draw (動員與現狀描繪)
**Tools**: `bm_canvas_create`, `bm_canvas_update_block`, `bm_pattern_search`, `bm_canvas_render`

## Workflow SOP

### Step 1: Create the canvas session (建立圖板會話)

Call `bm_canvas_create` (inputs: `title`, `industry`; optional `initial_value_proposition`)
and keep the returned `session_handle` and `canvas_id`. Every subsequent tool call needs this `session_handle`.

### Step 2: Socratic block-by-block filling (蘇格拉底式逐 Block 引導)

Do not fill all nine blocks at once. Guide in order — for each block, ask first, confirm concrete content, then write with `bm_canvas_update_block` (`action`: ADD / REPLACE_ALL / REMOVE):

1. **CUSTOMER_SEGMENTS + VALUE_PROPOSITION** (customer segments 顧客區隔 + value proposition 價值主張) — first ask: which specific pain point of the target segment does this claim solve? Reject vague statements like "we offer high-quality service" (拒絕模糊描述).
2. **CHANNELS** (通路) **+ CUSTOMER_RELATIONSHIPS** (客戶關係)
3. **REVENUE_STREAMS** (營收來源)
4. **KEY_RESOURCES** (關鍵資源) **+ KEY_ACTIVITIES** (關鍵活動)
5. **KEY_PARTNERS** (關鍵夥伴)
6. **COST_STRUCTURE** (成本結構)

### Step 3: Coherence check (語意連貫性檢查 — coherence rules)

After every update, run an internal check; on incoherence, warn immediately and guide a fix:

1. **VP-CS correspondence rule (VP-CS 對應律)**: every value proposition must map to at least one customer segment.
2. **RS-VP-CH support rule (RS-VP-CH 支持律)**: every revenue stream must have an explicit value proposition as its charging basis, and a matching channel for delivery/collection.
3. **Cost-Activity attribution rule (Cost-Activity 歸因律)**: every major cost item in the cost structure must trace back to a key activity or key resource.

The server enforces these three rules: a violating update returns **4001 Canvas_Logic_Conflict** and leaves the canvas unmodified. When you receive 4001, explain to the user which rule was broken and guide them to adjust and retry.

### Step 4: Diagnosis & pattern benchmarking (現況診斷與模式對標)

Use `bm_pattern_search` to benchmark against existing industry patterns and point out gaps between the canvas and classic patterns. The knowledge base is cross-library — 21-pattern big list (biglist21) + 55-pattern Gassmann (gassmann55), 76 patterns total; filter by `query` / `category` / `decoupling_stage` / `dimension` (Who/What/How/Why) / `pat_id` / `source` (biglist21 / gassmann55 / all). No match returns **4002 Pattern_NotFound** — that is by design; loosen the filters and retry.

### Step 5: SVG canvas render (九宮格 SVG 渲染)

When the canvas is filled enough to review, call `bm_canvas_render` (`session_handle`) to get a nine-block SVG of the canvas. The render shades blocks by completeness (空白區塊 #eeeeee / 有內容區塊 #d4edda / 標題列 #f5f5f5), shows at most the first 6 items per block (overflow marked 「⋯ 共 N 項」), and returns `block_counts` (各區塊項目數). Use it as a visual checkpoint before handing the canvas to ideation or report tooling; an unknown session or a session without a canvas returns **4003 Session_Expired**.

## Guardrails (守則)

- Don't conclude for the user; use questions to force out a concrete pain point and benefit.
- When `session_handle` expires (4003 Session_Expired), call `bm_canvas_create` again and restore the canvas content.
- When done, hand off to the next stage: load the `bm-ideation-recombination` skill for epicenter ideation (震央發想).
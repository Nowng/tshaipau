---
name: bm-canvas-diagnosis
description: Use when starting a Business Model Canvas workshop or mapping a business onto the 9-block BMC — guiding users through canvas creation, Socratic block-by-block filling, and logical coherence diagnosis. 商業模式圖板工作坊：建立 BMC、逐 Block 蘇格拉底式填寫與連貫性診斷。
---

# BMC Canvas & Diagnosis Skill (商業模式圖板繪製與現況診斷)

**Stage 適用階段**: Stage 1 — Mobilize & Draw (動員與現狀描繪)
**Tools**: `bm_canvas_create`, `bm_canvas_update_block`, `bm_pattern_search`, `bm_canvas_render`, `bm_canvas_snapshot`, `bm_canvas_rollback`, `bm_vpc_update_block`, `bm_vpc_render`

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

### Step 2.5: PMF-stage VPC refinement (PMF 階段 VPC 引導, v2.1)

When CUSTOMER_SEGMENTS / VALUE_PROPOSITION descriptions stay vague (Step 2, item 1 rejects vague
claims but the user still cannot articulate concrete pains/gains), switch to the VPC (Value
Proposition Canvas) lens before forcing the BMC blocks:

1. Guide the user through the VPC customer-side columns with `bm_vpc_update_block` (same
   single/batch XOR write modes as the BMC tool): **CUSTOMER_JOBS** — each item may carry
   `job_type` (`functional` / `social` / `emotional`), **PAINS**, **GAINS**. The VPC has 7 blocks
   in total (CUSTOMER_JOBS / PAINS / GAINS / CUSTOMER_SEGMENTS / PRODUCTS_SERVICES /
   PAIN_RELIEVERS / GAIN_CREATORS); PMF refinement starts on the customer side.
2. Call `bm_vpc_render` (`session_handle`) to produce the three-column SVG value map as a visual
   checkpoint; it mirrors `bm_canvas_render` (`{ status, svg, block_counts }`).
3. Once concrete pains/gains converge, write the refined VALUE_PROPOSITION (and CUSTOMER_SEGMENTS
   if needed) back to the BMC with `bm_canvas_update_block` and continue with Step 2.

**Caveats**: the VPC is **lazily created** — `session.vpc` appears only on the first successful
`bm_vpc_update_block` write-back (failed calls leave no empty VPC behind; there is no standalone
create tool). The VPC is **not** covered by `bm_canvas_snapshot` / `bm_canvas_rollback` (v1.8
anti-goal): rollbacks restore the BMC blocks only. Rendering before any successful VPC write
returns **4003 Session_No_Vpc**.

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

### Step 6: Named snapshots & rollback (命名快照與回滾, v1.2)

Before a risky batch rewrite (multiple `diffs` at once, an ideation pass, or a handoff), protect the
current state with a named snapshot: `bm_canvas_snapshot` (`session_handle`, `snapshot_label`;
optional `description`) deep-copies all nine blocks into the session and returns
`{ status: SNAPSHOT_CREATED, snapshot_id (snap_＋8 位十六進位), snapshot_label, created_at, block_item_counts }`.
Snapshotting the same label again **overwrites** the old snapshot (latest content wins).

If a rewrite goes wrong, `bm_canvas_rollback` (`session_handle`, `snapshot_label`) atomically
replaces `session.canvas.blocks` with a deep copy of the snapshot and updates `metadata.updated_at`
→ `{ status: CANVAS_RESTORED, restored_snapshot_label, restored_at }`. The snapshot is kept, so you
can roll back repeatedly; further canvas edits never pollute the stored snapshot. An unknown label
returns **4002 Snapshot_NotFound**; an unknown or expired session, or a session without a canvas,
returns **4003 Session_Expired**.

**Memory-layer semantics (記憶體層語意)**: snapshots live in the server's in-memory session store
(same 24-hour TTL as the session) — **程序重啟即消失** (gone on server restart). They are a
workshop safety net, not an archive: for a durable record, generate the HTML report
(`bm_report_generate`) instead.

## Guardrails (守則)

- Don't conclude for the user; use questions to force out a concrete pain point and benefit.
- Take a named snapshot before large batch rewrites; remember snapshots vanish on server restart.
- When `session_handle` expires (4003 Session_Expired), call `bm_canvas_create` again and restore the canvas content.
- When done, hand off to the next stage: load the `bm-ideation-recombination` skill for epicenter ideation (震央發想).
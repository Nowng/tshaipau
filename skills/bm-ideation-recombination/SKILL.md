---
name: bm-ideation-recombination
description: Use when breaking industry orthodoxy and generating alternative business models — epicenter-driven ideation, Gassmann 90% pattern recombination, and forcing three distinct prototypes (conservative, disruptive, asset-light). 震央發想與模式重組：打破產業主導邏輯，產出三套對比原型。
---

# Ideation & Pattern Recombination Skill (震央發想與模式重組)

**Stage 適用階段**: Stage 2 — Ideation & Prototyping (震央發想與原型構建)
**Tools**: `bm_epicenter_ideation`, `bm_pattern_browse`, `bm_pattern_search`, `bm_pattern_neighbors`, `bm_pattern_recombine`, `bm_canvas_update_block`, `bm_report_generate`, `bm_report_finalize`, `bm_pitch_deck_generate`

## Workflow SOP

### Step 1: Epicenter ideation (震央發想)

Call `bm_epicenter_ideation` (pick one `epicenter` of five; optional `constraints`):

- **Resource-driven** (資源驅動): starting from our existing assets, what new service could we create?
- **Offer-driven** (主張驅動): if we rebuilt from the value proposition itself, how would the canvas change?
- **Customer-driven** (顧客驅動): what if we entered from a completely unmet customer desire?
- **Finance-driven** (財務驅動): what if we designed the cash flow and pricing structure first?
- **Multiple-epicenter-driven** (多震央驅動): ideate from several epicenters at once, cross-stitched.

The tool returns ideation directions for the matching blocks (including knowledge-base pattern references `pattern_refs`) plus `canvas_hints` for all 9 blocks.
`pattern_refs` are real Gassmann PAT ids; use `bm_pattern_browse` to check the index for pattern context, or `bm_pattern_neighbors` to see graph-linked neighbors (圖譜關聯邊).
**Principle: never settle for the first idea** (不要太快愛上第一個商業模式).

### Step 2: Pattern search & cross-pollination (模式檢索與交叉聯想)

The knowledge base has two libraries: biglist21 and Gassmann 55. First use `bm_pattern_browse` (optional `dimension` filter: Who/What/How/Why) to get the PAT index of the 55 patterns, then use `bm_pattern_search` to find same-family and cross-family patterns:

- **Index browsing (索引巡覽)**: `bm_pattern_browse` lists PAT id / Chinese & English names / dimension / one-line concept; reference patterns by PAT id in conversation.
- **Copycat check (同業複製檢查)**: what do the leaders do? Are we differentiating or falling behind?
- **Graph neighbors (圖譜關聯)**: `bm_pattern_neighbors` returns complementary (COMBINES_WELL_WITH 互補) and opposite (OPPOSITE_TO 對立) neighbors of a PAT id; pick pattern pairs that are edge-linked.
- **Adversarial recombination (對抗性重組)**: find patterns you can "do backwards" (free → paid, paid → free).
- **Dual-pattern crossover (雙模式交叉)**: force-merge the logic of two industries.

### Step 3: Gassmann 90% forced recombination (Gassmann 90% 強制重組)

Call `bm_pattern_recombine` (`base_pattern_ids`: 2–3 **pattern names or PAT ids**, mixable; optional `innovation_goal`).
An unknown pattern id or a count outside [2,3] returns **4002 Pattern_NotFound**. Recombination produces a new combination model, cross-hypotheses, and `proposed_canvas_diffs` (ADD suggestions for five blocks).

### Step 4: Force three prototypes (產出三套原型)

You must present **3 distinct prototypes** for comparison:

| Prototype | Route | Action |
|---|---|---|
| Option A: Incremental (保守優化型) | Tune CH/CR | Keep existing resources and low risk |
| Option B: Disruptive (激進顛覆型) | Rebuild VP/RS | Introduce a two-sided platform (雙邊平臺) or subscription (訂閱制) |
| Option C: Asset-light (極限輕量型) | Strip KR/KA | Operate entirely through KP and open source (開源) |

Use `bm_canvas_update_block` to write the chosen prototype into the canvas (mind the 4001 coherence rules).
Each `proposed_canvas_diffs` item returned by `bm_pattern_recombine` is already shaped as an element of the `diffs` array — pass the whole array straight through in **batch mode** (`diffs`, 1–5 items; each `{block_name, action, items}`), no conversion needed:

```jsonc
{ "tool": "bm_canvas_update_block",
  "args": { "session_handle": "…",
            "diffs": [
              { "block_name": "VALUE_PROPOSITION", "action": "ADD", "items": [{ "text": "…" }] },
              { "block_name": "REVENUE_STREAMS",  "action": "ADD", "items": [{ "text": "…" }] }
            ] } }
```

Batch mode is **atomic** (原子性): if any item fails — including a 4001 coherence violation — the entire canvas rolls back to its pre-batch state. `diffs` and the single-block mode (`block_name`/`action`/`items`) are mutually exclusive; do not send both.

### Step 5: Report output (報告出稿)

When the prototype canvas is settled, produce a deliverable report:

1. Call `bm_report_generate` (`session_handle`) → single-file HTML with embedded nine-block SVG, inline styles, 繁中 labels, A4 print-ready. Each generation bumps `version` by 1; returns `{ status, version, generated_at, html }`.
2. Call `bm_report_finalize` (`session_handle`) to lock the report → `{ status, version, finalized_at }`. After finalize, `bm_report_generate` returns **4001**; finalizing without a prior generate also returns **4001**.

**Caveat:** the finalize lock is not idempotent-guarded — calling `bm_report_finalize` twice **re-stamps `finalized_at`** with the second call's time. Call it once, when the report is truly final.

### Step 6: Pitch deck outline (募資簡報大綱, v1.2)

When the settled prototype needs an investor-facing deliverable, call `bm_pitch_deck_generate`
(`session_handle` required; `target_audience`: VC_SEED / VC_SERIES_A / ANGEL_INVESTOR / CORPORATE_BOARD —
an invalid value returns **-32602**; optional `ask_amount` (positive) and `use_of_funds_breakdown`
(values ≤ 1 are read as percentage shares, > 1 as absolute NT$ amounts)). Financial parameters
follow the ratified priority order: **explicit call parameters → session simulation cache**
(`last_simulation_params` / `last_simulation_result`, written by `bm_simulation_run` /
`bm_multi_revenue_simulation`) **→ percentage-only degraded template** (with a hint to run
`bm_simulation_run` first for precise figures).

The output is a 10-slide zh-TW outline — 問題與機會, 解決方案, 市場機會, 商業模式, 單位經濟,
財務預測, 市場證據, 競爭格局, 團隊, 資金需求 — each slide carrying `slide_number`, `title`,
`key_bullets`, `source_canvas_blocks` and `speaker_notes`; slide 4 (商業模式) attaches
`financial_evidence` when a simulation basis exists. The result also includes
`pptx_export_ready_data` (`recommended_template`: zh-tw-pitch-standard, `total_slides`): the server
never emits binaries — the agent side builds the .pptx from that export-ready data.
An unknown, expired, or canvas-less session returns **4003 Session_Expired**.

## Guardrails (守則)

- Reference patterns by PAT id in conversation and on the canvas; avoid vague references.
- Every prototype must survive the Stage 3 stress test; hand off to the `bm-decoupling-stress-test` skill.
- Generate the pitch deck from the settled canvas; run a financial simulation first when the deck
  needs precise figures (otherwise it falls back to the percentage-only template).
- When `session_handle` expires (4003), rebuild the session and restore the content.
---
name: bm-ideation-recombination
description: Use when breaking industry orthodoxy and generating alternative business models — epicenter-driven ideation, Gassmann 90% pattern recombination, and forcing three distinct prototypes (conservative, disruptive, asset-light). 用於震央發想與模式重組：打破產業主導邏輯，產出三套對比原型。
---

# Ideation & Pattern Recombination Skill（震央發想與模式重組）

**Stage 適用階段**：階段二 — 震央發想與原型構建 (Ideation & Prototyping)
**Tools**：`bm_epicenter_ideation`, `bm_pattern_browse`, `bm_pattern_search`, `bm_pattern_neighbors`, `bm_pattern_recombine`, `bm_canvas_update_block`

## Workflow SOP

### Step 1: 震央發想 (Epicenter Ideation)

調用 `bm_epicenter_ideation`（`epicenter` 五選一，可傳 `constraints`）：

- **Resource-driven** 資源驅動：如果我們現有資產做為起點，能創造什麼新服務？
- **Offer-driven** 主張驅動：如果從價值主張本身重構，圖板會如何改變？
- **Customer-driven** 顧客驅動：如果從完全未被滿足的顧客渴望切入？
- **Finance-driven** 財務驅動：如果先設計金流與定價結構？
- **Multiple-epicenter-driven** 多震央驅動：同時從多個震央交錯發想。

回傳對應 Block 的發想方向（含知識庫模式引用 `pattern_refs`）與全部 9 個 Block 的 `canvas_hints`。
`pattern_refs` 為真實的 Gassmann PAT id；可用 `bm_pattern_browse` 查索引確認模式脈絡，或用 `bm_pattern_neighbors` 看其圖譜關聯邊。
**原則：永不滿足於第一個點子**（不要太快愛上第一個商業模式）。

### Step 2: 模式檢索與交叉聯想 (Pattern Search & Cross-Pollination)

知識庫含 biglist21 與 Gassmann 55 雙庫。先用 `bm_pattern_browse`（可帶 `dimension` 篩選 Who/What/How/Why）取得 55 個模式的 PAT 索引，再用 `bm_pattern_search` 找同類、異類模式：

- **索引巡覽**：`bm_pattern_browse` 列出 PAT id / 中英文名 / 維度 / 一句概念；對話中直接以 PAT id 引用模式。
- **同業複製檢查**：龍頭怎麼做？我們是差異化還是落後？
- **圖譜關聯**：`bm_pattern_neighbors` 查詢某個 PAT id 的互補（COMBINES_WELL_WITH）與對立（OPPOSITE_TO）neighbors，挑選有邊相連的模式對。
- **對抗性重組**：找出可以「反著做」的模式（免費變收費、收費變免費）。
- **雙模式交叉**：把兩個產業的邏輯強制疊合。

### Step 3: Gassmann 90% 強制重組 (Recombination)

調用 `bm_pattern_recombine`（`base_pattern_ids` 2–3 個**模式名稱或 PAT id**，可混用；可傳 `innovation_goal`）。
未知模式 id 或數量不在 [2,3] 會回傳 **4002 Pattern_NotFound**。重組產生新的組合模型與交叉假說，以及 `proposed_canvas_diffs`（五區塊之 ADD 建議）。

### Step 4: 產出三套原型 (Three Prototypes)

必須向團隊呈現 **3 個截然不同的原型**供比較：

| 原型 | 路線 | 動作 |
|---|---|---|
| 方案 A：保守優化型 (Incremental) | 微調 CH/CR | 維持現有資源與低風險 |
| 方案 B：激進顛覆型 (Disruptive) | 重構 VP/RS | 導入雙邊平臺或訂閱制 |
| 方案 C：極限輕量型 (Asset-light) | 剔除 KR/KA | 完全透過 KP 與開源運作 |

用 `bm_canvas_update_block` 把選定原型寫進圖板（注意 4001 完整性規則）。
`bm_pattern_recombine` 回傳的 `proposed_canvas_diffs` 每項已 shaped 為 `bm_canvas_update_block` 的輸入（`block_name` + `items`），可逐項一鍵寫回，無須轉接。

## Guardrails 守則

- 在對話與圖板中以 PAT id 引用模式，避免模糊指稱。
- 每個原型都要能通過 Stage 3 的壓力測試檢驗；銜接 `bm-decoupling-stress-test` skill。
- `session_handle` 失效（4003）時重建會話並復原內容。

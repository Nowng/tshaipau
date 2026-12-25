---
name: bm-ideation-recombination
description: Use when breaking industry orthodoxy and generating alternative business models — epicenter-driven ideation, Gassmann 90% pattern recombination, and forcing three distinct prototypes (conservative, disruptive, asset-light). 用於震央發想與模式重組：打破產業主導邏輯，產出三套對比原型。
---

# Ideation & Pattern Recombination Skill（震央發想與模式重組）

**Stage 適用階段**：階段二 — 震央發想與原型構建 (Ideation & Prototyping)
**Tools**：`bm_epicenter_ideation`, `bm_pattern_search`, `bm_pattern_recombine`, `bm_canvas_update_block`

## Workflow SOP

### Step 1: 震央發想 (Epicenter Ideation)

調用 `bm_epicenter_ideation`（`epicenter` 五選一，可傳 `constraints`）：

- **Resource-driven** 資源驅動：如果我們現有資產做為起點，能創造什麼新服務？
- **Offer-driven** 主張驅動：如果從價值主張本身重構，圖板會如何改變？
- **Customer-driven** 顧客驅動：如果從完全未被滿足的顧客渴望切入？
- **Finance-driven** 財務驅動：如果先設計金流與定價結構？
- **Multiple-epicenter-driven** 多震央驅動：同時從多個震央交錯發想。

回傳對應 Block 的發想方向（含知識庫模式引用 `pattern_refs`）與全部 9 個 Block 的 `canvas_hints`。
**原則：永不滿足於第一個點子**（不要太快愛上第一個商業模式）。

### Step 2: 模式檢索與交叉聯想 (Pattern Search & Cross-Pollination)

用 `bm_pattern_search` 從 21 個模式知識庫中找同類、異類模式：

- **同業複製檢查**：龍頭怎麼做？我們是差異化還是落後？
- **對抗性重組**：找出可以「反著做」的模式（免費變收費、收費變免費）。
- **雙模式交叉**：把兩個產業的邏輯強制疊合。

### Step 3: Gassmann 90% 強制重組 (Recombination)

調用 `bm_pattern_recombine`（`base_pattern_ids` 2–3 個**模式名稱**，可傳 `innovation_goal`）。
未知模式 id 或數量不在 [2,3] 會回傳 **4002 Pattern_NotFound**。重組產生新的組合模型與交叉假說。

### Step 4: 產出三套原型 (Three Prototypes)

必須向團隊呈現 **3 個截然不同的原型**供比較：

| 原型 | 路線 | 動作 |
|---|---|---|
| 方案 A：保守優化型 (Incremental) | 微調 CH/CR | 維持現有資源與低風險 |
| 方案 B：激進顛覆型 (Disruptive) | 重構 VP/RS | 導入雙邊平臺或訂閱制 |
| 方案 C：極限輕量型 (Asset-light) | 剔除 KR/KA | 完全透過 KP 與開源運作 |

用 `bm_canvas_update_block` 把選定原型寫進圖板（注意 4001 完整性規則）。

## Guardrails 守則

- 每個原型都要能通過 Stage 3 的壓力測試檢驗；銜接 `bm-decoupling-stress-test` skill。
- `session_handle` 失效（4003）時重建會話並復原內容。
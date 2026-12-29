# tshaipau Superwagui 規格遷移設計

- 日期：2026-12-29
- 狀態：Draft（待 human 核准；核准後才動工）
- Pipeline：superwagui @ tshaipau（目前 CLARIFYING，store：`.superwagui/specs/`）

## Intent 與 Why

tshaipau（BM-canvas MCP server，v1.2）在舊 superpowers/wagui 時代留下 40 份精心審核的規格（根目錄 `specs/`）：28 份 requirement、4 份 constraint、5 份 design decision、3 份 impl note；39 份 `confirmed`、1 份 `under_review`，每份帶完整 review 歷史（含 sensei 的拍板記錄）與程式碼引用（path＋行範圍＋digest），並溯源到 `ideas/` 原始文件。

專案現在已接入 superwagui pipeline（`.superwagui/`），但新 store 是空的——只有 stress 測試產物。本設計把 40 份舊規格與全部相關文件遷移到 superwagui 體系，讓新 store 成為單一事實來源，之後所有開發都跑在 gated pipeline 上。

**為什麼不砍掉重挖**：stress 測試已證明從程式碼結構挖掘會產生低品質規格（"The system shall always enforce arrow_function@112…" 這類機械敘述）；舊規格承載的意圖、決策理由、約束、對 ideas/ 的溯源，從程式碼挖不回來，且重挖＋重審核的成本比遷移更高。

## 用戶已拍板（2026-12-29 確認）

1. **作法**：逐項對照遷移（approach 2），不砍掉重挖（approach 1）。
2. **stress 測試產物**：歸檔，不刪除。
3. **範圍**：全部——`specs/` ＋ `docs/superpowers/` ＋ `.superpowers/sdd/` ＋ README/skills 的舊引用。

## Goals

- **G1**：40 份舊規格全數入駐 `.superwagui/specs/{requirements,design,impl}/`，ID、status、review 歷史、edges 保留；全部可被 current store 解析（smoke test 已過：40/40 parse，confirmed=39、under_review=1、0 malformed）。
- **G2**：每份規格通過對 v1.2 現行程式碼的 citation 驗證（`spwg verify` 的 citations 檢查綠）。
- **G3**：證據門檻（citations_ok、no_blocking_drift）真綠，不使用任何 `spwg override`。
- **G4**：stress/demo 產物全部歸檔到 `archive/`。
- **G5**：外圍文件更新：README 的 wg_* 工作流程敘述 → spwg 指令；`docs/superpowers/` → `docs/superwagui/`；`.superpowers/sdd/` → 歸檔。
- **G6**：遷移工作本身走完整個 superwagui pipeline 直到 DONE。

## Non-goals

- 不重新挖掘新規格（那是 `spwg-reverse` 的獨立請求）。
- 不改產品程式碼（`src/`、`tests/`）——遷移只動文件與 store。
- 不改寫規格內容，除了 citation 修正與必要的 status 轉換。
- 不動 `ideas/`（12 份原始文件是引用來源，必須保留）。
- 不動與本任務無關的既有 untracked 檔案（`image/`、`pnpm-lock.yaml`、`v1.1-boss-review.md`、用戶手冊）。

## Anti-goals

- 不把全部 confirmed 規格降級成 under_review 再逐項人工重確認（那是 re-seed 作法的代價）。
- 不刪除任何舊產物（歸檔優先；git 歷史也保留）。
- 不用 `spwg override` 繞過 citation/drift 失敗。

## Constraints

- **C1**：舊檔 frontmatter 與 current SpecNodeSchema 相容（已驗證：type 映射 requirement/constraint→`requirements/`、design-decision→`design/`、impl-note→`impl/`；所有 ID 符合 id 格式）。
- **C2**：citation digest＝行內容 trim 後的 sha256（`packages/spec-core/src/verify/digest.ts` 的 `computeDigest`）。**Builder check 實測修正（2026-12-29）**：40 份規格的 56 條 `sources:` 引用實際分佈為 44 條→`ideas/*.md`、12 條→`docs/superpowers/**`、**零條指向 `src/`／`tests/`**（代碼引用只存在 review notes 的散文裡）；56／56 digest 目前全部吻合（被引用的 ideas／docs 檔案未被改動）。因此「v1.1／v1.2 改過程式碼導致 digest 失配」的前提不成立；唯一必然失配的是 Phase 3 把 `docs/superpowers/` 搬到 `docs/superwagui/` 之後的那 12 條路徑（機械 re-cite，內容不變、digest 仍有效）。程式碼對齊不由 citations 保證——Phase 2 的範圍見下方「待拍板問題」。
- **C3**：drift 檢查依賴 `.superwagui/facts.json`（現有 2026-12-27 快照，49 files）；verify 對 stale facts 會自動重掃。根目錄 `facts/` 已 gitignore（舊輸出，不碰）。
- **C4**：pipeline 現況 CLARIFYING；本設計經 human 核准後才 advance 到 DESIGN_REVIEW。
- **C5**：測試指令 `npm test`（vitest run）。Builder check 實測：27 個測試檔／434 tests，baseline 全綠（舊記載「21 個測試檔」已過時，在此修正）。
- **C6**：`.superwagui/` 目前 untracked 但未 ignore；store 應納入 git（與舊 `specs/` 被 tracking 一致）。
- **C7**：session ctx 還含 demo 資料（req.stress.05–10、tasks T1–T3）；SPEC_BINDING/PLANNING 的 record 指令會自然取代。

## Approaches

### Approach 1：砍掉重挖（spwg-reverse）——已否決

從程式碼掃描挖掘 candidates → seed → review queue。Trade-off：新鮮無包袱、結構與現行程式碼必然一致；但丟失全部意圖/歷史/決策/溯源，stress 測試已示範挖掘品質問題，且 40 份重挖＋重審核工時更高。用戶否決。

### Approach 2：逐項對照遷移——採用（用戶確認）

子選項：

- **2a：經 candidates.json 重新 seed**——seed 會把所有項降級為 under_review/unknown、丟失 review 歷史與 confirmed status，40 份全部要人工重確認。**否決**。
- **2b：直接檔案搬遷（git mv）＋自動驗證＋逐項修正——採用**。理由：smoke test 證明 40/40 可解析；`spwg verify` 的 citations/drift 檢查就是自動漂移清單；修正迴圈沿用舊 writeback 紀律（每筆修正附 review entry）。保留 ID、status、歷史、edges。

**2b 的 trade-off**：舊 confirmed status 直接繼承——若某份規格的語意已漂移但 citation 恰好仍吻合，verify 抓不到。緩解：逐項對照階段仍要求對現行程式碼做語意比對（不是只跑機械 citation 檢查）；user 對每 domain 批次的修正清單抽查。

## 遷移設計

### Phase 0：歸檔

- `archive/superwagui-stress-trial-2026-12/`：`.superwagui/specs/specs/`（雙層巢狀的 trial store：21 份 req.stress.* ＋ `_meta/`）、`.superwagui/stress-candidates.json`、`.superwagui/replacement-04.md`、`.superwagui/plan.json`（demo plan）
- `archive/superpowers-sdd-2026-12/`：`.superpowers/sdd/` 整份（舊 workflow 執行歷史）
- 舊 `specs/_meta/events.jsonl`（舊事件日誌）隨舊目錄歸檔；歸檔後清掉空目錄，`.superpowers/` 若空一併移除
- 注意：`.superwagui/facts.json` 留在原位（live facts，verify 會用）；`session.json` 留在原位（live pipeline state）

### Phase 1：store 搬遷

- `git mv specs/requirements/*.md → .superwagui/specs/requirements/`（32 檔）
- `git mv specs/design/*.md → .superwagui/specs/design/`（5 檔）
- `git mv specs/impl/*.md → .superwagui/specs/impl/`（3 檔）
- 移除舊 `specs/` 空殼（`tests/` 本空、`_meta/` 已歸檔）
- store 納入 git（C6）；`.gitignore` 建議加 `.superwagui/facts.json`（產生物）；`session.json` 是否提交由 builder 決定（建議提交——pipeline 狀態可 review）
- 驗證：`spwg doctor` 顮示 40 specs、0 malformed

### Phase 2：citation 重驗證與逐項對照（核心）

> **範圍待 sensei 拍板（builder check 發現，見下方「待拍板問題」Q1）**：實測顯示 sources 沒有代碼引用可 re-cite，以下迴圈的實際範圍（只修機械失敗 vs 逐項語意對照 vs 加代碼錨點）取決於拍板結果。

1. **基線**：`spwg scan`（重掃 facts）→ `spwg verify --test-cmd "npm test"` → 收集 failing citations（digest_mismatch / line_range / missing_file）＋ drift 清單
2. **逐項處理**（按 domain 分批：canvas／模擬／財務／壓力／包裝／工具／skills）：
   - citation 失敗 → 重新定位現行程式碼位置，更新 sources（path/startLine/endLine/digest），附 review entry `{at, by, action: "edit", note: "v1.2 遷移 re-cite：<原因>"}`
   - 語意漂移（行為變了但 citation 仍吻合，或主題已不存在）→ 回報 sensei 拍板：更新敘述／supersede／reject 附理由
   - 無漂移 → 附一筆遷移記錄（`action: "note"`，標註遷移日期與執行者），status 維持 confirmed
3. **重跑 verify** 直到 citations＋drift 綠
- digest 重算：用 `computeDigest(absPath, startLine, endLine)`；builder 可寫小 helper 批次處理
- 人工介入點：sensei 只對「語意漂移」項拍板（每 domain 一批、一次訊息）；機械 re-cite 由 agent 執行

### Phase 3：外圍文件

- `docs/superpowers/{specs,plans}/` → `docs/superwagui/{specs,plans}/`（git mv，保留結構；本設計文檔即在 `docs/superwagui/specs/`）
- `README.md`（44–54 行）：spec-sync 段從 `wg_scan`/`wg_verify_citations`/`wg_check_drift`/writeback/`wg_coverage` 改寫為對應 spwg 指令（status/advance/seed/review/verify/coverage）與新 store 路徑；順帶檢查 README 其他 stale 引用（如 `docs/superpowers/` 路徑提及）
- **順序決定（已定）**：本 Phase 的 `docs/superpowers/` 搬遷必須發生在 Phase 2 基線 verify **之前**（或搬遷後立即機械 re-cite 那 12 條路徑），否則基線會報 12 個 missing_file。實作時兩種擇一，builder 可自決。
- `reports/v1.0-implementation-report.md`：歷史記錄，內容不改
- `skills/`（4 份 bm-* SKILL.md）：grep 未見 wg_* 引用，預期不動（實作時再確認）

### Phase 4：pipeline 推進與收尾

- human 核准本設計 → `advance DESIGN_REVIEW` → `record design` → **SPEC_BINDING**：用 `spwg-bind-design-to-specs` 把遷移驗收標準 bind 成新 spec（如 `req.migration-*`）→ **PLANNING**（`spwg-plan-with-specs`，任務綁 spec_ids）→ **IMPLEMENTING**（Phase 0–3）→ **VERIFYING**（`spwg-verify-before-finish`）→ **REVIEWING** → **FINISHING** → **DONE**
- Worktree 注意：`.superwagui/` 尚未 commit；若用 git worktree 隔離，worktree 看不到未追蹤檔→Phase 1 先 commit store 基線，或直接在主工作區開 branch 實作（遷移只動文件/store，風險低）。plan 級決定。

## Acceptance Criteria

- **AC1**：`.superwagui/specs/` 含 40 份規格；`spwg doctor` 0 malformed；ID/status/歷史與原件一致（除刻意修正：citation 更新＋review entry）
- **AC2**：`spwg verify --test-cmd "npm test"` exit 0（tests＋citations＋drift 全綠）
- **AC3**：全程無 `spwg override` 記錄
- **AC4**：stress/demo 產物在 `archive/`；舊 `specs/` 目錄消失（git mv 歷史保留）；`.superpowers/sdd/` 已歸檔
- **AC5**：README 與 active 文件無 wg_* 引用
- **AC6**：pipeline state = DONE

## Left to the Builder

- git 操作細節：mv 粒度、commit 拆分、`.gitignore` 調整、session.json 是否提交
- re-cite helper script（批次算 digest、套用 sources 更新）
- 修正迴圈的分批順序與分組
- 是否建 index.db（`repair --fix`）——file-scan fallback 可用，建了較快
- README 改寫的具體措辭

## 待拍板問題（builder check 提出，sensei 決定後本節改寫進 Phase 2 並移除）

**Q1 — Phase 2 的定位是什麼？**（實測：sources 零代碼引用、56／56 digest 吻合，「re-cite 迴圈」幾乎是空的）
- (a) 只 verify-and-fix 實際失敗項：迴圈只剩 12 條 docs 路徑 re-cite；快，但 AC2／G2 的「對 v1.2 現行程式碼驗證」變成空話——綠燈只證明文件引用一致，不證明與代碼對齊。
- (b) 同時幫規格補 v1.2 代碼錨點：drift 偵測從此真正有用；但改寫規格內容，與 Non-goals「不改寫規格內容」衝突，需明確授權。
- (c) 不動 sources，但逐項對 40 份做語意對照（對照現行代碼／測試），結果記入 review entry；真正語意漂移的才進 supersede／reject。

**Q2 —「reject」的終態是什麼？**（store 無 `rejected` status；`superseded`／`deleted` 都需要 successor edge＋review event，supersede 流程要求寫一份 replacement spec 且它會是 under_review——寫「墓碑 successor」與 Non-goals 衝突；且 citation／drift gate 對 `store.list()` 全部節點跑、無 status 過濾，退役規格照樣要過驗證）
- (i) delete＋successor edge（successor 是誰？）
- (ii) 只在有 v1.2 替代規格時 supersede
- (iii) status 不動，rejection 記入 review entry（最輕；但規格留在 store 裡繼續參與 gate）；AC1 的「40 份」是否含退役規格也要明說。

**已由 builder check／本人解決並摺入上方的項**：12 條 docs 引用在 Phase 3 搬遷後的路徑 re-cite（機械、已允許）與順序決定；session ctx 的 stale demo flags（testsPassed／citationsPassed／driftPassed=TRUE）由第一次真實 `spwg verify` 自然覆蓋；C5 測試數修正；facts 覆蓋（ideas／docs 引用走 digest fallback，無需額外工作）；`bm-know-vc-terms` 維持 under_review；worktree／branch 細節留給 plan。

## Risks

- **R1**：語意漂移但 citation 恰好吻合，verify 抓不到 → 逐項語意比對＋user 抽查緩解
- **R2**：v1.1/v1.2 改動大，citation 失敗量大 → 修正工時高但機械；先跑 verify 拿實際清單再估
- **R3**：部分舊規格主題已被 v1.2 移除 → supersede/reject 流程，sensei 拍板
- **R4**：`.superwagui/` untracked 狀態下的 branch/worktree 操作混亂 → Phase 1 先 commit 基線
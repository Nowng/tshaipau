分支确认无误。现在查看该文件的提交历史差异与 store 中的边引用情况:I've confirmed the initial commit `bf9543b` contained `supersedes-source → bm-req-transport`, and a bulk normalization in `0c1229e` changed it to `supersedes`. Now I'll check the remaining items: `supersedes` usage elsewhere, file bodies, alignment docs, and the legacy document.調查完成,未修改任何檔案。以下為結論與證據:

# 結論:**REMOVE**(建議移除此邊)

`.superwagui/specs/design/bm-dd-legacy-tool-names.md:17-18` 的 `type: supersedes / to: bm-req-transport` 是對齊階段批量建邊時產生的機械式錯連,其後經純型別改名固化,語義上站不住腳。

## 證據一:邊的來源時間線(對齊階段產物,非語義決策)

| Commit | 事件 |
|---|---|
| `bf9543b`(initial commit, 2026-12-25) | 檔案born於 `specs/design/bm-dd-legacy-tool-names.md`,邊即存在但型別為**無效值** `supersedes-source` → `bm-req-transport` |
| — | `archive/legacy-specs-meta-2026-12/events.jsonl:56-57`:04:06:21.644/.646 兩節點各有 `link` 事件,屬同一秒內 ~10 個节点的批量連結(:50-57,含 bm-req-canvas-schema、bm-req-tool-epicenter 等)→ **批量自動建邊,非逐條推理** |
| `0c1229e`(2026-12-25 13:40,「normalize edge types to valid store enum」) | 13 檔批量改名 `supersedes-source→supersedes`(見 `bm-req-transport.md:26-30` review note、events.jsonl:96)。**只改型別名稱,未重驗 target** |
| `066c5f7` / `edacdd8` | 搬遷至 `.superwagui/specs/`;語義比對審核注記 |

## 證據二:語義驗證——不存在任何「命名決策 supersedes 傳輸需求」的關係

- **bm-dd-legacy-tool-names**(`design/bm-dd-legacy-tool-names.md:9`):「商業模式AI教練.md 舊工具命名已由 v1.0.0 Spec 取代」。舊名(mcp_canvas_visualizer 等 5 支)在 `ideas/商業模式AI教練.md:16-27`(§二 MCP Tools 設計);新名(bm_canvas_create 等 10 支)在 `v1.0.0 Spec:84-262`(§3 工具詳細規格),由 bm-req-tool-* 節點各自承接(如 bm-req-tool-canvas-create 引 Spec:88-141)。
- **bm-req-transport**(`requirements/bm-req-transport.md:9`):傳輸協定 JSON-RPC 2.0,source 為 `v1.0.0 Spec:1-26`。該傳輸段**零提及**命名/舊/取代(grep 無命中);僅 :18 的 tools/list 屬協定機制,與工具命名無涉。
- **sensei 拍板的決策 5**(events.jsonl:78-79;`bm-dd-legacy-tool-names.md:22-27`):取代對象是「v1.0.0 Spec **這份文件**」(舊檔定位為歷史構想文件),不是傳輸需求節點。
- **store 邊詞彙**:僅 3 種——`related_to`(27)、`derives_from`(12)、`supersedes`(**全 store 僅這 1 條**)。慣例上決策↔需求的關聯是需求端發 `derives_from`(如 `bm-req-tool-financial.md:18 → bm-dd-simulation-tools`)。bm-req-transport 自身僅有一條出邊 `derives_from → bm-con-tech-stack`(:17-18),無其他入邊。
- 錯連機制推測:建邊 agent 要找「v1.0.0 Spec 的代表節點」,取了其首段(Spec:1-26)衍生的第一個 requirement 節點 bm-req-transport——與審核「alignment phase mislink」的判斷一致。

## 證據三:移除影響範圍——不會孤立任何主張

- 全 repo grep:**沒有任何節點引用 bm-dd-legacy-tool-names**;除自身檔案外僅 events.jsonl 的歷史 create/link/note 事件(:28,56,78,79)。邊本身匿名、無 id 被引用。
- bm-req-transport 的外部引用(`archive/superpowers-sdd-2026-12/sdd/2026-12-25-bm-orchestrator-mcp-v1/progress.md:48`、`task-6-review.md:8`、`task-6-report.md:15,39`、`reports/v1.0-implementation-report.md:47`)皆為**節點狀態/偏差 D-1 敘述**,不依賴此邊。
- 語義比對審核已結案(`bm-dd-legacy-tool-names.md:32-36`,2026-12-29 batch 4/6):結論 historical、「無 live 主張依賴」、D-5 封閉(src/ 零 legacy 工具名)。
- 移除後該節點成為零邊節點,但其 status: confirmed、自帶 source 引用(商業模式AI教練.md:1-67)與決策 5 注記,仍是完整的獨立歷史記錄。

## 備選:若 sensei 想保留對齊軌跡 → RETYPE

可改為 `related_to` 指向承載新命名的 bm-req-tool-* 節點(與 5 支舊工具對應:bm-req-tool-canvas-create、bm-req-tool-pattern-search、bm-req-tool-hypothesis、bm-req-tool-storyboard、bm-req-tool-simulation-run/stress)。但審核已認定此決策純歷史、無 live 依賴,加 5+ 條邊屬噪音;**REMOVE 較乾淨**。若未來真需要 supersedes 語義,store 既有先例(`bm-req-tool-stress.md:39` 審核注記)方向是「requirement 指向 decision」,而非「命名決策指向不相干需求」。
---
id: bm-req-gassmann55-kb
type: requirement
ears: event
status: confirmed
nature: technical
origin: explicit
confidence: 0.9
title: Gassmann 55 經典商業模式卡知識庫與雙庫檢索整合（76＝BigList21＋Gassmann55）
sources:
  - path: docs/superwagui/specs/2026-12-25-v1.1-polish-design.md
    startLine: 5
    endLine: 5
    digest: sha256:db776eb10318287c0563d5bf988a3a51e449e15b1c181fdf964d516ba49ef582
    certainty: static
  - path: ideas/MCP 專用 55 種經典商業模式知識庫與知識圖譜 (55 Business Model Knowledge Base &
      Graph).md
    startLine: 1
    endLine: 25
    digest: sha256:896887342c5a8bb4297cff28e744791393b260bfc66b1b21a4f14543580bf072
    certainty: static
  - path: ideas/MCP 專用商業模式理論與核心框架庫 (Theoretical Frameworks & Models).md
    startLine: 46
    endLine: 55
    digest: sha256:da1c64c46fae2cafb861afdeee5ed5a31766ed389b321941b17011ae94a0afde
    certainty: static
edges:
  - type: related_to
    to: bm-req-tool-pattern-search
  - type: related_to
    to: bm-know-gassmann
review:
  - at: 2026-12-29
    by: agent
    action: create
    note: v1.6 SPEC_BINDING：依 v1.6 design §C.1 補節（sensei 核准 m02394）；涵蓋 v1.1 時期已合併之
      gassmann55 整合（reverse-engineered 節點）；status under_review，cycle 末驗證後
      transition confirmed
  - at: 2026-12-29
    by: agent
    action: create
  - at: 2026-12-29
    by: sensei
    action: transition
    note: v1.6 §C.1 spec 补齐（sensei 准 m00637；实作已落地于 v1.1 cycle，本节点为追认）
  - at: 2026-12-29
    by: agent
    action: note
    note: "v1.7-nrr 證據結案（②KB 實作）：commit 8bac4c4（scripts/parse-gassmann55.mjs pure parse(md) export＋CLI、idempotent output；src/data/gassmann55.json 55 卡、CVC decoupling-stage 55/55 mapped、CWW/OPP edges symmetric 8 repairs）；src/engine/pattern_db.ts 雙庫整合；tests/pattern_db.test.ts:104-105,126-127 釘住雙庫總數 76 筆"
---

當使用者呼叫 bm_pattern_search／bm_pattern_browse 時，系統應跨雙知識庫檢索：biglist21（src/data/patterns.json，21 模式、9 欄位）與 gassmann55（src/data/gassmann55.json，55 張 Gassmann《The Business Model Navigator》經典模式卡、8 欄位），共 76 筆。Gassmann 卡欄位：pat_id、name_zh/name_en、dimension（Who/What/How/Why 4D 神奇三角形）、core_concept、representative_companies、decoupling_stages、edges（combines_well_with/opposite_to/evolved_from）。檢索能力：query（中/英文名稱與核心概念、不分大小寫子字串比對）、source（biglist21/gassmann55/all，預設 all 跨庫合併）、category（僅 biglist21）、dimension（僅 Gassmann55）、pat_id（大小寫不拘精確卡號、回傳單筆並附 neighbors）、decoupling_stage（跨庫統一過濾）；無符合結果回傳 JSON-RPC 錯誤 4002 Pattern_NotFound。實作：src/engine/pattern_db.ts（loadGassmann55/lookupGassmann55/getPatternNeighbors/searchPatterns）、src/handlers/tools.ts:344-356。整合於 v1.1 時期合併（v1.1-polish-design.md:5：298 tests、14 tools）。存檔審查結論（archive/superpowers-sdd-2026-12/ 為 git-ignored、不作引用來源，結論記錄於內文）：Verdict「With fixes」（0 Critical／1 Important／3 Minor）。
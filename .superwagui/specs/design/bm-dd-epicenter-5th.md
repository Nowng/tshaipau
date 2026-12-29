---
id: bm-dd-epicenter-5th
type: design-decision
ears: optional
status: confirmed
nature: technical
origin: inferred
confidence: 0.6
title: 對齊決策：震央 enum 4 種 vs 5 種
sources:
  - path: ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md
    startLine: 199
    endLine: 215
    digest: sha256:dee0ddffc75764252208e4b5bcac8d89385db2d0985981f635b49ec45368f93c
    certainty: static
  - path: ideas/MCP 專用商業模式創新與動態演化引擎 (Innovation Mechanics, Recombination &
      Stress-Testing).md
    startLine: 5
    endLine: 13
    digest: sha256:2a2d20e44810f80ada6f14d529e4489e572d163dd06fedd8b7453c43469c08fe
    certainty: static
edges: []
review:
  - at: 2026-12-25
    by: agent
    action: create
    note: init from ideas/ documents (alignment phase)
  - at: 2026-12-25
    by: sensei
    action: note
    note: 2026-12-25 使用者拍板：決策 2＝加：bm_epicenter_ideation enum 加入第 5 值
      Multiple（多震央驅動）。已更新至 bm-req-tool-epicenter。
  - at: 2026-12-25
    by: sensei
    action: transition
    note: 決策 2＝加：bm_epicenter_ideation enum 加入第 5 值 Multiple（多震央驅動）。已更新至
      bm-req-tool-epicenter。
  - at: 2026-12-29
    by: agent
    action: note
    note: "semantic-compare-2026-12（batch 3/6 pattern-knowledge/ideation/decoupling researcher）：結論=無漂移；決策已落實生效：EPICENTERS 第 5 值＝Multiple-epicenter-driven（src/schema/bm_schemas.ts:35-41）、EPICENTER_LABELS 譯「多震央驅動」（recombination.ts:441）、 Multiple 產生跨全四維方向(:574)；tests 覆蓋 5 值；enum 實際字串與 note shorthand 語義一致，無需裁決"
  - at: 2026-12-29
    by: agent
    action: note
    note: "sensei 准 2026-12-29（③.3）：src/handlers/prompts.ts:67 FACILITATOR_SOP 階段二 Step 1 文字『四大震央』（僅列 4 項）過時→已修正為『五大震央』並補第 5 項『多震央驅動（多震央交叉組合，方向涵蓋全四維）』；修正於本循環獨立 commit 落地；無測試釘 prompt 文字（tests/e2e.test.ts:109、tests/prompts_ext.test.ts:67 只檢查 prompt 名稱）；全 repo grep『四大震央』僅此一處"
---


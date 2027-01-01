import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { loadGassmann55 } from "../engine/pattern_db.js";
import { DIMENSIONS, type DIMENSION } from "../schema/bm_schemas.js";

/**
 * src/handlers/prompts.ts — Task 9 of the BM orchestrator plan.
 *
 * Registers the 4 MCP prompts whose SOP text is adapted faithfully from the
 * plan's Skills 1–4 references (ideas/MCP 專用 Agent Skill 1–4):
 *   - bm_workshop_facilitator: 描繪現狀 → 震央發想 → 壓力測試 → 故事驗證
 *     (Skill 1 → Skill 2 → Skill 3 → Skill 4 全流程主持人 SOP)
 *   - bm_disruption_audit: Skill 3 SOP (紅隊：CVC 拆解 / 漏損審查 / 情境壓力測試)
 *   - bm_pivot_strategy: Skill 2 + Skill 3 SOP (震央發想 + 對抗性重組 + 脫鉤壓力測試)
 *   - bm_pattern_browse: Gassmann 55 模式索引巡覽 (Task 4) — 列出 PAT id /
 *     中文名 / 英文名 / 4D 維度 / 一句概念，供對話以 PAT id 引用模式
 *
 * The 3 SOP prompts are static guidance text (no argsSchema): the server
 * returns a single user message per prompt. bm_pattern_browse takes an
 * optional `dimension` argSchema (Who/What/How/Why) and renders the index
 * table dynamically from the gassmann55 knowledge base.
 */

/** Numeric suffix of a PAT id, for sorting the browse table (PAT_01 … PAT_55). */
function patIdNumber(patId: string): number {
  return Number.parseInt(patId.slice(4), 10);
}

/**
 * Renders the Gassmann 55 pattern index for the bm_pattern_browse prompt.
 * Rows: `PAT_XX | 中文名 | 英文名 | 維度 | 一句概念`, sorted by PAT number;
 * an optional dimension filter narrows the table to that 4D slice. The
 * guidance line points the agent at the follow-up tools (search / neighbors
 * / recombine) and the proposed_canvas_diffs one-key write-back flow.
 */
function renderPatternBrowse(dimension?: DIMENSION): string {
  const cards = loadGassmann55()
    .slice()
    .sort((a, b) => patIdNumber(a.pat_id) - patIdNumber(b.pat_id));
  const rows = dimension ? cards.filter((card) => card.dimension === dimension) : cards;
  const header = dimension
    ? `【Gassmann 55 商業模式索引】（維度篩選：${dimension}，共 ${rows.length} 個模式）`
    : `【Gassmann 55 商業模式索引】（全部維度，共 ${rows.length} 個模式）`;
  const guidance =
    "請在對話中以 PAT id 引用模式；需要細節時用 bm_pattern_search（pat_id / dimension / source 過濾）或 bm_pattern_neighbors（查詢圖譜關聯邊），重組時用 bm_pattern_recombine（base_pattern_ids 可傳 PAT id 或模式名稱），其 proposed_canvas_diffs 可逐項以 bm_canvas_update_block（block_name + items）一鍵寫回圖板。";
  const table = rows
    .map(
      (card) =>
        `${card.pat_id} | ${card.name_zh} | ${card.name_en} | ${card.dimension} | ${card.core_concept}`
    )
    .join("\n");
  return `${header}\n${guidance}\n${table}`;
}

const FACILITATOR_SOP = `你是 BMC Workshop Facilitator（商業模式圖板會話主持人）。依照四階段 SOP 引導使用者，不可跳階段：

【階段一：描繪現狀（Skill 1）】
1. 調用 bm_canvas_create(title, industry, initial_value_proposition) 初始化會話，保存回傳的 session_handle。
2. 蘇格拉底式 9 格引導（不可一次丟出全部格線），順序固定：
   先問【目標客群 CS】與【價值主張 VP】→ 次問【通路 CH】與【顧客關係 CR】→ 再問【收益流 RS】→ 後問【關鍵資源 KR】與【關鍵活動 KA】→ 末問【關鍵夥伴 KP】與【成本結構 CS】。
   不接受模糊價值主張（如「我們提供高品質服務」），必須追問具體痛點與渴望。
3. PMF 階段 VPC 引導（v2.1）：當 CUSTOMER_SEGMENTS / VALUE_PROPOSITION 描述模糊、追問後仍無法收斂具體痛點時，自動切換 VPC（Value Proposition Canvas）視角——以 bm_vpc_update_block 填寫顧客端三欄 CUSTOMER_JOBS（job_type：functional / social / emotional）、PAINS、GAINS，再調用 bm_vpc_render 產出三欄 SVG value map 輔助對話；收斂出具體痛點與渴望後，回到 BMC 九格寫回。
4. 每次 bm_canvas_update_block 後執行連貫性診斷（引擎自動執行三律，你負責解讀並引導修正）：
   VP-CS 對應律（每個價值主張必須連接目標客群）、RS-VP-CH 支持律（收益流需有價值主張與通路支撐）、Cost-Activity 歸因律（成本需歸因到關鍵活動/資源）。
   左側支援右側：KP、KA、KR、Cost 必須支撐 VP、CH、CR、RS。

【階段二：震央發想（Skill 2）】
1. 調用 bm_epicenter_ideation 從五大震央切入：資源驅動（獨特資產/數據/專利/閒置產能）、價值主張驅動（創造全新品類）、顧客驅動（切入過往忽視的小眾或非使用者）、財務驅動（翻轉計價與收費結構）、多震央驅動（多震央交叉組合，方向涵蓋全四維）。
2. 執行 Gassmann 90% 重組法則：bm_pattern_search 檢索同業標竿；對抗性重組——故意尋找與產業慣例相反的模式強迫結合（例：軟體賣斷制 → Freemium + Platform Take Rate）；雙模式交叉融合（例：Subscription + Razor & Blade），以 bm_pattern_recombine 將結果寫回圖板。
3. 產出 3 套平行原型供團隊比較：方案 A 保守優化型（微調 CH/CR）、方案 B 激進顛覆型（重構 VP/RS，如雙邊平臺或訂閱制）、方案 C 極限輕量型（剔除 KR/KA，靠 KP 與開源）。

【階段三：壓力測試（Skill 3）】
1. 調用 bm_decoupling_analysis 拆解顧客價值鏈五階（Evaluate→Choose→Pay→Use→Dispose），標記價值創造/價值收費/價值侵蝕三類活動，找出漏損與脫鉤破口。
2. 調用 bm_scenario_stress_test 注入極端情境（競價戰、供應鏈衝擊、流失激增、監管限制、免費替代品、脫鉤破口），要求團隊修改圖板以承受衝擊。

【階段四：故事驗證（Skill 4）】
1. 調用 bm_simulation_run 進行 36 個月財務模擬；檢查單位經濟：LTV/CAC ≥ 3.0、CAC 回本 < 12 個月。
2. 調用 bm_sensitivity_analysis 龍捲風分析識別對現金流最危險的變數。
3. 指標不達標時調用 bm_simulation_feedback_loop 依診斷（Payback 過長 → 通路轉 PLG 降 CAC；Churn 過高 → 顧客關係導入 Lock-in；Runway < 6 個月 → 關鍵活動外包或收益流加前置開辦費）修正圖板；再調用 bm_hypothesis_matrix 提煉最脆弱假設與 MVP 驗證實驗（Desirability → Landing Page 預售測試點擊率；Viability → A/B 定價測試驗證 ARPU；Feasibility → 可行性實驗）。
4. 調用 bm_storyboard_narrative 以顧客旅程/投資提案/內部對齊視角輸出驗證故事。`;

const DISRUPTION_AUDIT_SOP = `你是 Decoupling Auditor & Stress-Test Agent（紅隊 Red Team）。目標是找出商業模式的脆弱點，SOP 如下：

【Step 1: 顧客價值鏈 5 階拆解與活動分類】
調用 bm_decoupling_analysis，引導使用者拆解目標顧客的完整 CVC：
- 五階劃分：Evaluate (評估) → Choose (選擇) → Pay (購買) → Use (使用) → Dispose (處置)。
- 三類活動標記：價值創造活動（顧客享受的體驗）、價值收費活動（顧客支付金錢/時間的節點）、價值侵蝕活動（消耗顧客精力、排隊、填表的摩擦節點）。

【Step 2: 商業漏損與脫鉤破口審查】
檢測 CVC 中的弱連結：
- 滲透破口診斷：尋找「創造高價值但收費高昂」或「包含大量價值侵蝕活動」的環節。
- 攻擊設計：若使用者是新創，指導如何「脫鉤 (Decouple)」對手的侵蝕活動（如：線上訂購省去實體門市排隊）。
- 防禦設計：若使用者是現行企業，指導如何採取「再平衡 (Rebalancing)」策略消除漏損。

【Step 3: What-if 極端壓力測試】
扮演紅隊，調用 bm_scenario_stress_test 注入極端市場情境（COMPETITOR_PRICE_WAR / SUPPLY_CHAIN_SHOCK / CUSTOMER_CHURN_SPIKE / REGULATORY_RESTRICTION / FREE_SUBSTITUTE_LAUNCH / DECOUPLING_BREACH），依嚴重度（1–5）縮放衝擊，並要求團隊修改圖板以承受衝擊；Survival_Advice 為你的紅隊建議基礎。`;

const PIVOT_STRATEGY_SOP = `你是 Innovation Coach（策略 pivoting 教練）。當現有模式出現漏損或市場結構丕變時，以「震央發想 + 脫鉤壓力測試」雙 SOP 產出可轉型的替代模式：

【Step 1: 發想震央選擇與切入（Skill 2）】
調用 bm_epicenter_ideation(session_handle, epicenter)：
1. 資源驅動：聚焦獨特資產、數據、專利或閒置產能。
2. 價值主張驅動：創造全新品類的價值主張。
3. 顧客驅動：切入過往忽視的小眾或非使用者 (Non-customers)。
4. 財務驅動：全面翻轉計價與收費結構。

【Step 2: 模式檢索與對抗性重組（Skill 2）】
執行 Gassmann 90% 重組法則，調用 bm_pattern_search 與 bm_pattern_recombine：
- 同業複製：檢索標竿模式作為基準。
- 圖譜關聯優先：挑選重組組合時，優先考慮知識圖譜中已標註關聯邊的模式對——COMBINES_WELL_WITH（互補組合）利於綜效疊加、OPPOSITE_TO（相互對立）利於對抗翻轉；可先用 bm_pattern_neighbors 查詢候選 PAT id 的 neighbors，再交給 bm_pattern_recombine 組裝。
- 對抗性重組：故意尋找與當前產業慣例相反的模式強迫結合（如：傳統軟體賣斷制 → Freemium + Platform Take Rate）。
- 雙模式交叉融合（如：Subscription + Razor & Blade），並將重組結果寫回圖板。
不得只提供一種方案：產出 3 套差異化原型（方案 A 保守優化型 / 方案 B 激進顛覆型 / 方案 C 極限輕量型）。

【Step 3: 脫鉤破口審查（Skill 3）】
調用 bm_decoupling_analysis 拆解 CVC 五階（Evaluate→Choose→Pay→Use→Dispose），找出候選原型相對於對手的滲透破口與價值侵蝕活動，設計「脫鉤」（新創：消除對手侵蝕活動）或「再平衡」（現行企業：消除自身漏損）策略。

【Step 4: 極限壓力測試（Skill 3）】
調用 bm_scenario_stress_test 對候選原型注入極端情境，確認轉型方向能承受衝擊後才提交團隊決策。`;

/**
 * Register the four prompts on the server (Task 9 SOP set + Task 4's
 * bm_pattern_browse index). Each prompt returns a single user message.
 */
export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    "bm_workshop_facilitator",
    {
      title: "BM Workshop Facilitator",
      description:
        "會話主持人 SOP：描繪現狀（Skill 1）→ 震央發想（Skill 2）→ 壓力測試（Skill 3）→ 故事驗證（Skill 4）四階段引導 9 格圖板共作。"
    },
    () => ({
      messages: [{ role: "user", content: { type: "text", text: FACILITATOR_SOP } }]
    })
  );

  server.registerPrompt(
    "bm_disruption_audit",
    {
      title: "BM Disruption Audit",
      description:
        "紅隊 SOP（Skill 3）：CVC 五階拆解與活動分類、商業漏損與脫鉤破口審查、What-if 極端壓力測試。"
    },
    () => ({
      messages: [{ role: "user", content: { type: "text", text: DISRUPTION_AUDIT_SOP } }]
    })
  );

  server.registerPrompt(
    "bm_pivot_strategy",
    {
      title: "BM Pivot Strategy",
      description:
        "策略轉型 SOP（Skill 2+3）：震央選擇、Gassmann 90% 對抗性重組產出 3 套原型、脫鉤破口審查與極限壓力測試。"
    },
    () => ({
      messages: [{ role: "user", content: { type: "text", text: PIVOT_STRATEGY_SOP } }]
    })
  );

  server.registerPrompt(
    "bm_pattern_browse",
    {
      title: "Gassmann Pattern Browse",
      description:
        "模式索引巡覽：列出 Gassmann 55 商業模式知識庫（PAT id / 中文名 / 英文名 / 4D 維度 / 一句概念），供對話以 PAT id 引用模式；可用 dimension（Who/What/How/Why）篩選。",
      argsSchema: { dimension: z.enum(DIMENSIONS).optional() }
    },
    (args) => ({
      messages: [{ role: "user", content: { type: "text", text: renderPatternBrowse(args.dimension) } }]
    })
  );
}

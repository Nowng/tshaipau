/**
 * engine/stress.ts — bm_scenario_stress_test: What-if scenario injection with
 * block-keyed shocks scaled by severity (1..5). The 6-value UPPER_SNAKE_CASE
 * scenario enum (COMPETITOR_PRICE_WAR / SUPPLY_CHAIN_SHOCK /
 * CUSTOMER_CHURN_SPIKE / REGULATORY_RESTRICTION / FREE_SUBSTITUTE_LAUNCH /
 * DECOUPLING_BREACH) is pinned by store decision bm-dd-scenario-enum (final
 * 2026-12-25) and src/schema/bm_schemas.ts SCENARIO_TYPES. Shock themes follow
 * the 創新與動態演化引擎 §五 (five external shocks + decoupling attack) and
 * Skill 3 Step 3 (block impact mapping).
 */
import type { BLOCK_KEY, SCENARIO_TYPE } from "../schema/bm_schemas.js";

export interface Shock {
  block_key: BLOCK_KEY;
  effect: string;
}

export interface StressResult {
  scenario_name: string;
  shocks: Shock[];
  survival_advice: string[];
}

interface ShockTemplate {
  block_key: BLOCK_KEY;
  /** Minimum severity at which this shock is injected; shocks are monotone in severity. */
  min_severity: number;
  /** Magnitude base; the injected effect embeds scale × severity as {n}. */
  scale: number;
  /** Effect text; {n} is replaced by the severity-scaled magnitude. */
  effect: string;
}

interface ScenarioTemplate {
  scenario_name: string;
  templates: ShockTemplate[];
  survival_advice: string[];
}

const SCENARIOS: Record<SCENARIO_TYPE, ScenarioTemplate> = {
  COMPETITOR_PRICE_WAR: {
    scenario_name: "COMPETITOR_PRICE_WAR — 同業惡性價格戰，ARPU 與毛利受壓",
    templates: [
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 1,
        scale: 15,
        effect: "同業惡性價格戰壓低 ARPU（低嚴重度區間約 15–30%），收益流萎縮約 {n}%"
      },
      {
        block_key: "CUSTOMER_RELATIONSHIPS",
        min_severity: 2,
        scale: 12,
        effect: "顧客被低價吸引流失，關係維繫與毛利結構受壓約 {n}%"
      },
      {
        block_key: "CUSTOMER_SEGMENTS",
        min_severity: 4,
        scale: 10,
        effect: "價格敏感客群佔比上升約 {n}%，客群組合與毛利結構需重分配"
      }
    ],
    survival_advice: [
      "避免跟進價格戰，強化差異化與轉換成本",
      "以 LTV/CAC 重算獲客經濟，優先保留高價值客群",
      "推出守門型免費層（freemium）攪截價格敏感客群的轉換"
    ]
  },
  SUPPLY_CHAIN_SHOCK: {
    scenario_name: "SUPPLY_CHAIN_SHOCK — 供應鏈與原物料衝擊，COGS 與交付成本暴漲",
    templates: [
      {
        block_key: "COST_STRUCTURE",
        min_severity: 1,
        scale: 20,
        effect: "原物料與關鍵成本項（COGS）暴漲約 {n}%，毛利結構受壓"
      },
      {
        block_key: "KEY_PARTNERS",
        min_severity: 2,
        scale: 12,
        effect: "供應鏈中斷暴露單一依賴，交付成本與供貨量衝擊約 {n}%"
      },
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 4,
        scale: 8,
        effect: "成本轉嫁受限，收益流被迫吸收約 {n}% 漲幅"
      }
    ],
    survival_advice: [
      "關鍵資源多源化（multi-sourcing），降低單一 KEY_PARTNERS 依賴",
      "重議 KEY_PARTNERS 合約價格與交付條件",
      "以替代品與製度設計降低 COST_STRUCTURE 暴險，必要時調整定價轉嫁"
    ]
  },
  CUSTOMER_CHURN_SPIKE: {
    scenario_name: "CUSTOMER_CHURN_SPIKE — 客戶流失率激增，LTV 與留存受壓",
    templates: [
      {
        block_key: "CUSTOMER_RELATIONSHIPS",
        min_severity: 1,
        scale: 15,
        effect: "月度流失率飆升至平時的 2–3 倍，關係維繫成本上升約 {n}%"
      },
      {
        block_key: "CUSTOMER_SEGMENTS",
        min_severity: 2,
        scale: 12,
        effect: "高流失客群佔比上升約 {n}%，客群組合需重分配"
      },
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 4,
        scale: 15,
        effect: "流失激增拉低 LTV，收益流萎縮約 {n}%"
      }
    ],
    survival_advice: [
      "以 MaRTM 評估顧客價格敏感度，保留高留存、高 LTV 客群",
      "重估 TAM/SAM，收縮至剛性需求客群（rebalancing）",
      "建立流失預警與挽回機制，將固定成本轉化為變動成本以承受流失衝擊"
    ]
  },
  REGULATORY_RESTRICTION: {
    scenario_name: "REGULATORY_RESTRICTION — 法規合規限制與禁令，固定 OpEx 上升",
    templates: [
      {
        block_key: "KEY_ACTIVITIES",
        min_severity: 1,
        scale: 15,
        effect: "關鍵活動的合規暴露需重審，約 {n}% 流程需合規改造"
      },
      {
        block_key: "COST_STRUCTURE",
        min_severity: 2,
        scale: 12,
        effect: "固定 OpEx（合規與法務成本）上升約 {n}%，擠壓毛利"
      },
      {
        block_key: "CUSTOMER_RELATIONSHIPS",
        min_severity: 4,
        scale: 10,
        effect: "資料隱私與告知義務拉高顧客信任成本約 {n}%"
      }
    ],
    survival_advice: [
      "盤點 KEY_ACTIVITIES 的合規暴露（資料隱私、智慧財產、Fair Use），預留合規緩衝期",
      "建立法規情資掃描與合規長官角色，將合規內建於產品",
      "準備業務模式備援：市場多元化與合規產品線"
    ]
  },
  FREE_SUBSTITUTE_LAUNCH: {
    scenario_name: "FREE_SUBSTITUTE_LAUNCH — 免費替代品震撼上市，CAC 與轉換率受壓",
    templates: [
      {
        block_key: "VALUE_PROPOSITION",
        min_severity: 1,
        scale: 18,
        effect: "價值主張被免費替代品稀釋，轉換誘因與不可替代性下降約 {n}%"
      },
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 2,
        scale: 12,
        effect: "付費轉換被免費替代者截流，轉換率滑落、收益流萎縮約 {n}%"
      },
      {
        block_key: "KEY_RESOURCES",
        min_severity: 4,
        scale: 15,
        effect: "免費替代品推高獲客成本（CAC，中等衝擊約 50%），關鍵資源與通路的投入需重估約 {n}%"
      }
    ],
    survival_advice: [
      "重構 VALUE_PROPOSITION 的不可替代性（數據、生態、信任）",
      "評估導入生成式 AI 自衛，或與免費替代者合作而非對抗",
      "加速產品迭代，縮短與免費替代者的價值差距，以 LTV/CAC 重校獲客投入"
    ]
  },
  DECOUPLING_BREACH: {
    scenario_name: "DECOUPLING_BREACH — 顧客價值鏈脫鉤攻擊，Revenue leakage 上升",
    templates: [
      {
        block_key: "VALUE_PROPOSITION",
        min_severity: 1,
        scale: 15,
        effect: "價值創造與計費環節被脫鉤者切離，收益外洩（revenue leakage）與 VP 完整性下降約 {n}%"
      },
      {
        block_key: "CHANNELS",
        min_severity: 2,
        scale: 12,
        effect: "關鍵通路被繞開，約 {n}% 通路觸達受影響，外洩缺口擴大"
      },
      {
        block_key: "KEY_PARTNERS",
        min_severity: 4,
        scale: 10,
        effect: "夥伴關係被脫鉤滲透，約 {n}% 合作環節需重估"
      }
    ],
    survival_advice: [
      "以 Teixeira 脫鉤理論盤點 CVC 中被竊取的價值環節",
      "將被脫鉤的價值重新內化或加價（rebalancing）",
      "監控 Decoupling Cost Delta 與顧客價格敏感度（MaRTM），提前卡位被脫鉤環節"
    ]
  }
};

/** Default severity when the caller omits it (Skill 3: moderate shock). */
const DEFAULT_SEVERITY = 3;

export function stressTest(scenarioType: SCENARIO_TYPE, severity: number = DEFAULT_SEVERITY): StressResult {
  const scenario = SCENARIOS[scenarioType];
  const shocks: Shock[] = scenario.templates
    .filter((t) => t.min_severity <= severity)
    .map((t) => ({
      block_key: t.block_key,
      effect: t.effect.replace("{n}", String(t.scale * severity))
    }));
  return {
    scenario_name: scenario.scenario_name,
    shocks,
    survival_advice: [...scenario.survival_advice]
  };
}

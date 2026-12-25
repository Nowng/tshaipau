/**
 * engine/stress.ts — bm_scenario_stress_test: What-if scenario injection with
 * block-keyed shocks scaled by severity (1..5). The 6-value scenario enum
 * (incl. Decoupling_Attack) is pinned by store decision bm-dd-scenario-enum
 * and src/schema/bm_schemas.ts SCENARIO_TYPES. Shock themes follow the
 * 創新與動態演化引擎 §五 (five external shocks + decoupling attack) and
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
  Market_Collapse: {
    scenario_name: "Market_Collapse — 整體市場需求崩縮",
    templates: [
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 1,
        scale: 15,
        effect: "主要收益流規模萎缩約 {n}%，收益預測需下修"
      },
      {
        block_key: "CUSTOMER_SEGMENTS",
        min_severity: 2,
        scale: 10,
        effect: "目標客群付費意愿下降，付費转化率滑落約 {n}%"
      },
      {
        block_key: "VALUE_PROPOSITION",
        min_severity: 4,
        scale: 12,
        effect: "價值主張的迫切性貶值，需重述約 {n}% 的差異化理由"
      }
    ],
    survival_advice: [
      "重估 TAM/SAM，收縮至剛性需求客群（rebalancing）",
      "將固定成本轉化為變動成本（用量計費、外包）以承受需求崩縮",
      "以 MaRTM 評估顧客價格敏感度，保留高留存、高 LTV 客群"
    ]
  },
  Regulatory_Shock: {
    scenario_name: "Regulatory_Shock — 法規與合規禁令",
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
        effect: "合規與法务成本上升約 {n}%，擠壓毛利"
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
  Tech_Disruption: {
    scenario_name: "Tech_Disruption — 技術顛覆與免費替代品",
    templates: [
      {
        block_key: "VALUE_PROPOSITION",
        min_severity: 1,
        scale: 18,
        effect: "價值主張被免費替代品稀釋，不可替代性下降約 {n}%"
      },
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 2,
        scale: 12,
        effect: "付費轉換被免費替代者截流，收益流萎縮約 {n}%"
      },
      {
        block_key: "KEY_RESOURCES",
        min_severity: 4,
        scale: 15,
        effect: "關鍵資源（技術棧、數據）過時風險上升約 {n}%"
      }
    ],
    survival_advice: [
      "重構 VALUE_PROPOSITION 的不可替代性（數據、生態、信任）",
      "評估導入生成式 AI 自衛，或與顛覆者合作而非對抗",
      "加速產品迭代，縮短與免費替代者的價值差距"
    ]
  },
  Cost_Explosion: {
    scenario_name: "Cost_Explosion — 供應鏈中斷與成本暴漲",
    templates: [
      {
        block_key: "COST_STRUCTURE",
        min_severity: 1,
        scale: 20,
        effect: "关键成本項暴漲約 {n}%，毛利結構受壓"
      },
      {
        block_key: "KEY_PARTNERS",
        min_severity: 2,
        scale: 12,
        effect: "單一 KEY_PARTNERS 依賴暴露，約 {n}% 供貨量需多源替代"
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
      "以替代品與製度設計降低 COST_STRUCTURE 暴險，必要时調整定價轉嫁"
    ]
  },
  Competitor_Blitz: {
    scenario_name: "Competitor_Blitz — 價格戰與免費替代者",
    templates: [
      {
        block_key: "REVENUE_STREAMS",
        min_severity: 1,
        scale: 15,
        effect: "價格戰壓低 ARPU，收益流萎縮約 {n}%"
      },
      {
        block_key: "CUSTOMER_RELATIONSHIPS",
        min_severity: 2,
        scale: 12,
        effect: "顧客被低價吸引流失，關係維繫成本上升約 {n}%"
      },
      {
        block_key: "CUSTOMER_SEGMENTS",
        min_severity: 4,
        scale: 10,
        effect: "價格敏感客群占比上升約 {n}%，客群組合需重分配"
      }
    ],
    survival_advice: [
      "避免跟進價格戰，强化差異化與轉換成本",
      "以 LTV/CAC 重算獲客經濟，優先保留高價值客群",
      "推出守門型免費層（freemium）攪截價格敏感客群的轉換"
    ]
  },
  Decoupling_Attack: {
    scenario_name: "Decoupling_Attack — 脫鉤者竊取價值創造環節",
    templates: [
      {
        block_key: "VALUE_PROPOSITION",
        min_severity: 1,
        scale: 15,
        effect: "價值創造環節被脫鉤者竊取，VP 完整性下降約 {n}%"
      },
      {
        block_key: "CHANNELS",
        min_severity: 2,
        scale: 12,
        effect: "關鍵通路被繞開，約 {n}% 通路觸達受影響"
      },
      {
        block_key: "KEY_PARTNERS",
        min_severity: 4,
        scale: 10,
        effect: "伙伴關係被脱鉤滲透，約 {n}% 合作環節需重估"
      }
    ],
    survival_advice: [
      "以 Teixeira 脫鉤理論盤點 CVC 中被竊取的價值環節",
      "將被脫鉤的價值重新內化或加價（rebalancing）",
      "監控 Decoupling Cost Delta 與顧客價格敏感度（MaRTM），提前卡位被脱鉤環節"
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
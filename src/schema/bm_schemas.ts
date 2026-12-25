import { z } from "zod";

// ---------------------------------------------------------------------------
// Enums (exact values pinned by the plan's Global Constraints / store decisions)
// ---------------------------------------------------------------------------

/** 9 canvas blocks; uppercase keys so COST_STRUCTURE never collides with CUSTOMER_SEGMENTS (both "CS" in source docs). */
export const BLOCK_KEYS = [
  "CUSTOMER_SEGMENTS",
  "VALUE_PROPOSITION",
  "CHANNELS",
  "CUSTOMER_RELATIONSHIPS",
  "REVENUE_STREAMS",
  "KEY_RESOURCES",
  "KEY_ACTIVITIES",
  "KEY_PARTNERS",
  "COST_STRUCTURE"
] as const;
export type BLOCK_KEY = (typeof BLOCK_KEYS)[number];

export const CANVAS_ACTIONS = ["ADD", "REPLACE_ALL", "REMOVE"] as const;
export type CANVAS_ACTION = (typeof CANVAS_ACTIONS)[number];

export const CATEGORIES = ["Revenue", "Platform", "Operation", "Strategy", "ALL"] as const;
export type CATEGORY = (typeof CATEGORIES)[number];

export const CVC_STAGES = ["Evaluate", "Choose", "Pay", "Use", "Dispose"] as const;
export type CVC_STAGE = (typeof CVC_STAGES)[number];

/** Gassmann 55-Model KB dimensions (Task 2). */
export const DIMENSIONS = ["Who", "What", "How", "Why"] as const;
export type DIMENSION = (typeof DIMENSIONS)[number];

/** 5 values incl. Multiple-epicenter-driven (store decision bm-dd-epicenter-5th). */
export const EPICENTERS = [
  "Resource-driven",
  "Offer-driven",
  "Customer-driven",
  "Finance-driven",
  "Multiple-epicenter-driven"
] as const;
export type EPICENTER = (typeof EPICENTERS)[number];

/** 6 UPPER_SNAKE_CASE values per store decision bm-dd-scenario-enum (final 2026-12-25). */
export const SCENARIO_TYPES = [
  "COMPETITOR_PRICE_WAR",
  "SUPPLY_CHAIN_SHOCK",
  "CUSTOMER_CHURN_SPIKE",
  "REGULATORY_RESTRICTION",
  "FREE_SUBSTITUTE_LAUNCH",
  "DECOUPLING_BREACH"
] as const;
export type SCENARIO_TYPE = (typeof SCENARIO_TYPES)[number];

export const PRICING_MODELS = [
  "Subscription",
  "Pay-per-use",
  "Transaction-fee",
  "Freemium"
] as const;
export type PRICING_MODEL = (typeof PRICING_MODELS)[number];

/** Cost types for decoupling analysis (Spec §3 bm_decoupling_analysis). */
export const COST_TYPES = ["Financial", "Time", "Effort"] as const;
export type COST_TYPE = (typeof COST_TYPES)[number];

/** Narrative perspectives for the storyboard tool (Skill 3 workflow). */
export const PERSPECTIVES = [
  "Customer_Journey",
  "Investor_Pitch",
  "Internal_Alignment"
] as const;
export type PERSPECTIVE = (typeof PERSPECTIVES)[number];

// ---------------------------------------------------------------------------
// Tool input schemas — one per tool, with inferred TS types
// ---------------------------------------------------------------------------

/** bm_canvas_create */
export const canvasCreateInput = z.object({
  title: z.string(),
  industry: z.string(),
  initial_value_proposition: z.string().optional()
});
export type CanvasCreateInput = z.infer<typeof canvasCreateInput>;

/** Canvas item; id is uuid but optional on input (assigned server-side on ADD). */
export const canvasItemSchema = z.object({
  id: z.uuid().optional(),
  text: z.string(),
  tags: z.array(z.string()).optional(),
  link_to_block_id: z.string().optional()
});
export type CanvasItem = z.infer<typeof canvasItemSchema>;

/** bm_canvas_update_block */
export const updateBlockInput = z.object({
  session_handle: z.string(),
  block_name: z.enum(BLOCK_KEYS),
  action: z.enum(CANVAS_ACTIONS),
  items: z.array(canvasItemSchema)
});
export type UpdateBlockInput = z.infer<typeof updateBlockInput>;

/** bm_pattern_search — every field optional; source defaults to "all". */
export const patternSearchInput = z.object({
  query: z.string().optional(),
  category: z.enum(CATEGORIES).optional(),
  decoupling_stage: z.enum(CVC_STAGES).optional(),
  source: z.enum(["biglist21", "gassmann55", "all"]).default("all"),
  dimension: z.enum(DIMENSIONS).optional(),
  pat_id: z.string().optional()
});
export type PatternSearchInput = z.infer<typeof patternSearchInput>;

/** bm_pattern_neighbors — exact Gassmann 55-Model card id (case-insensitive). */
export const patternNeighborsInput = z.object({
  pat_id: z.string()
});
export type PatternNeighborsInput = z.infer<typeof patternNeighborsInput>;

/** bm_pattern_recombine — 2..3 base patterns. */
export const patternRecombineInput = z.object({
  session_handle: z.string(),
  base_pattern_ids: z.array(z.string()).min(2).max(3),
  innovation_goal: z.string().optional()
});
export type PatternRecombineInput = z.infer<typeof patternRecombineInput>;

/** bm_decoupling_analysis */
export const decouplingAnalysisInput = z.object({
  session_handle: z.string(),
  industry_cvc_steps: z.array(
    z.object({
      stage: z.enum(CVC_STAGES),
      activity_name: z.string(),
      cost_type: z.enum(COST_TYPES)
    })
  )
});
export type DecouplingAnalysisInput = z.infer<typeof decouplingAnalysisInput>;

/** bm_epicenter_ideation */
export const epicenterIdeationInput = z.object({
  session_handle: z.string(),
  epicenter: z.enum(EPICENTERS),
  constraints: z.array(z.string()).optional()
});
export type EpicenterIdeationInput = z.infer<typeof epicenterIdeationInput>;

/** bm_scenario_stress_test */
export const scenarioStressTestInput = z.object({
  session_handle: z.string(),
  scenario_type: z.enum(SCENARIO_TYPES),
  severity: z.number().int().min(1).max(5).optional()
});
export type ScenarioStressTestInput = z.infer<typeof scenarioStressTestInput>;

/** bm_financial_simulator */
export const financialSimulatorInput = z.object({
  session_handle: z.string(),
  pricing_model: z.enum(PRICING_MODELS),
  // Task 7 carryover (plan Review Focus #4): positivity guards so cac/arpu = 0
  // surface as -32602 instead of a HEALTHY verdict; churn bounded 0..1 while
  // churn = 0 stays legal (Task 6 keeps its Infinity guard for that case).
  estimated_cac: z.number().positive().optional(),
  estimated_arpu: z.number().positive().optional(),
  monthly_churn_rate: z.number().min(0).max(1).optional(),
  fixed_costs_monthly: z.number().positive().optional()
});
export type FinancialSimulatorInput = z.infer<typeof financialSimulatorInput>;

/** bm_simulation_run (Skill 4). Review Focus: arpu/cac <= 0 rejected here so the
 *  handler surfaces JSON-RPC -32602 instead of computing nonsense.
 *  Task 9 carry-over M-4: months capped at 1200 (100 years) so a hostile
 *  caller cannot request an unbounded simulation loop.
 *  Task 9b: optional initial_customers (non-negative integer) overrides the
 *  30%-of-cash launch-cohort seed; 0 is a valid degenerate seed. */
export const simulationRunInput = z.object({
  cac: z.number().positive(),
  arpu: z.number().positive(),
  monthly_churn_rate: z.number().min(0).max(1),
  fixed_opex_monthly: z.number().min(0),
  starting_cash: z.number().positive(),
  months: z.number().int().min(1).max(1200).default(36),
  initial_customers: z.number().int().min(0).optional()
});
export type SimulationRunInput = z.infer<typeof simulationRunInput>;

/** bm_sensitivity_analysis (Skill 4). variable_ranges requires both cac and churn.
 *  Task 9 carry-over I-2: each range tuple must satisfy 0 < lo < hi — inverted,
 *  degenerate or non-positive ranges are rejected at parse time so the tool
 *  surfaces JSON-RPC -32602, matching its description's "無效區間回傳 -32602"
 *  claim. Task 9 carry-over M-4: trials capped at 100000. */
const rangeTuple = z
  .tuple([z.number(), z.number()])
  .refine(([lo, hi]) => lo < hi && lo > 0, "range must satisfy 0 < lo < hi");
export const sensitivityInput = z.object({
  variable_ranges: z.object({ cac: rangeTuple, churn: rangeTuple }),
  trials: z.number().int().positive().max(100000).default(1000)
});
export type SensitivityInput = z.infer<typeof sensitivityInput>;

/** bm_simulation_feedback_loop. No inputSchema in Spec (added by decision
 *  bm-dd-simulation-tools); results shape mirrors Task 7's feedbackLoop inputs. */
export const feedbackLoopInput = z.object({
  session_handle: z.string(),
  results: z.object({
    payback_months: z.number().min(0),
    monthly_churn_rate: z.number().min(0).max(1),
    runway_months: z.number().min(0)
  })
});
export type FeedbackLoopInput = z.infer<typeof feedbackLoopInput>;

/** bm_hypothesis_matrix */
export const hypothesisMatrixInput = z.object({
  session_handle: z.string()
});
export type HypothesisMatrixInput = z.infer<typeof hypothesisMatrixInput>;

/** bm_storyboard_narrative */
export const storyboardNarrativeInput = z.object({
  session_handle: z.string(),
  perspective: z.enum(PERSPECTIVES)
});
export type StoryboardNarrativeInput = z.infer<typeof storyboardNarrativeInput>;

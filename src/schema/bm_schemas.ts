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

/** Single batch write-back entry for bm_canvas_update_block (v1.1 Task 1). */
export const canvasDiffSchema = z.object({
  block_name: z.enum(BLOCK_KEYS),
  action: z.enum(CANVAS_ACTIONS),
  items: z.array(canvasItemSchema)
});
export type CanvasDiffInput = z.infer<typeof canvasDiffSchema>;

/**
 * bm_canvas_update_block — 二選一寫回模式（v1.1 Task 1）：單筆模式提供
 * block_name/action/items，批次模式提供 diffs 陣列（1–5 筆）。同時提供
 * 兩種模式、兩種都不提供、或單筆模式只給部分欄位 → parse 失敗 → JSON-RPC
 * -32602（不新增 error code）。
 */
export const updateBlockInput = z
  .object({
    session_handle: z.string(),
    block_name: z.enum(BLOCK_KEYS).optional(),
    action: z.enum(CANVAS_ACTIONS).optional(),
    items: z.array(canvasItemSchema).optional(),
    diffs: z.array(canvasDiffSchema).min(1).max(5).optional()
  })
  .superRefine((val, ctx) => {
    const legacyGiven = val.block_name !== undefined || val.action !== undefined || val.items !== undefined;
    if (val.diffs !== undefined) {
      if (legacyGiven) {
        ctx.addIssue({
          code: "custom",
          message: "diffs 與 block_name/action/items 為二選一模式，不可同時提供"
        });
      }
      return;
    }
    if (!legacyGiven) {
      ctx.addIssue({
        code: "custom",
        message: "需提供 diffs（批次模式）或 block_name/action/items（單筆模式）其一"
      });
      return;
    }
    if (val.block_name === undefined || val.action === undefined || val.items === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "單筆模式需同時提供 block_name、action、items"
      });
    }
  });
export type UpdateBlockInput = z.infer<typeof updateBlockInput>;

// ---------------------------------------------------------------------------
// v1.8 T3 (bm-req-vpc-canvas): VPC (Value Proposition Canvas) — sibling
// schema family to the BMC above. The 7 block keys follow the VPC convention
// (customer side + value map); items extend canvasItemSchema with an optional
// job_type used by CUSTOMER_JOBS semantics. Design §5-1: structural
// validation only — job_type consistency and link targets are never
// enforced anywhere in the VPC pipeline.
// ---------------------------------------------------------------------------

export const VPC_BLOCK_KEYS = [
  "CUSTOMER_JOBS",
  "PAINS",
  "GAINS",
  "CUSTOMER_SEGMENTS",
  "PRODUCTS_SERVICES",
  "PAIN_RELIEVERS",
  "GAIN_CREATORS"
] as const;
export type VPC_BLOCK_KEY = (typeof VPC_BLOCK_KEYS)[number];

/** VPC item: canvasItemSchema + optional job_type (functional/social/emotional).
 *  job_type carries meaning in CUSTOMER_JOBS only but is accepted in any
 *  block — consistency is optional semantics (design §5-1), never enforced. */
export const vpcItemSchema = canvasItemSchema.extend({
  job_type: z.enum(["functional", "social", "emotional"]).optional()
});
export type VpcItem = z.infer<typeof vpcItemSchema>;

/** One batch write-back entry for bm_vpc_update_block — mirrors canvasDiffSchema. */
export const vpcDiffSchema = z.object({
  block_name: z.enum(VPC_BLOCK_KEYS),
  action: z.enum(CANVAS_ACTIONS),
  items: z.array(vpcItemSchema)
});
export type VpcDiffInput = z.infer<typeof vpcDiffSchema>;

/**
 * bm_vpc_update_block — mirrors updateBlockInput exactly (v1.8 T3): single
 * mode provides block_name/action/items, batch mode provides diffs (1–5).
 * Providing both modes, neither, or a partial single mode → parse failure →
 * JSON-RPC -32602 (no new error codes).
 */
export const vpcUpdateBlockInput = z
  .object({
    session_handle: z.string(),
    block_name: z.enum(VPC_BLOCK_KEYS).optional(),
    action: z.enum(CANVAS_ACTIONS).optional(),
    items: z.array(vpcItemSchema).optional(),
    diffs: z.array(vpcDiffSchema).min(1).max(5).optional()
  })
  .superRefine((val, ctx) => {
    const legacyGiven = val.block_name !== undefined || val.action !== undefined || val.items !== undefined;
    if (val.diffs !== undefined) {
      if (legacyGiven) {
        ctx.addIssue({
          code: "custom",
          message: "diffs 與 block_name/action/items 為二選一模式，不可同時提供"
        });
      }
      return;
    }
    if (!legacyGiven) {
      ctx.addIssue({
        code: "custom",
        message: "需提供 diffs（批次模式）或 block_name/action/items（單筆模式）其一"
      });
      return;
    }
    if (val.block_name === undefined || val.action === undefined || val.items === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "單筆模式需同時提供 block_name、action、items"
      });
    }
  });
export type VpcUpdateBlockInput = z.infer<typeof vpcUpdateBlockInput>;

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

/** bm_composite_stress_test (v1.2 Task 4): 2–4 scenarios stacked as a
 *  compound strike. Severity is a required 1–5 integer per boss review §1;
 *  financial params are optional (Q1 three-tier priority — the handler falls
 *  back to the session simulation cache, then to degraded % statements). */
export const compositeStressInput = z.object({
  session_handle: z.string(),
  scenarios: z
    .array(
      z.object({
        scenario_type: z.enum(SCENARIO_TYPES),
        severity: z.number().int().min(1).max(5)
      })
    )
    .min(2)
    .max(4),
  correlation_multiplier: z.number().positive().finite().optional(),
  financial: z
    .object({
      starting_cash: z.number().positive().optional(),
      fixed_opex_monthly: z.number().min(0).optional(),
      cac: z.number().positive().optional(),
      arpu: z.number().positive().optional(),
      monthly_churn_rate: z.number().min(0).max(1).optional()
    })
    .optional()
});
export type CompositeStressInput = z.infer<typeof compositeStressInput>;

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
  // v1.7 (bm-req-nrr): optional net-revenue rates feeding the NRR formula
  // (財務機制 §二.4); schema-bounded 0..1 so out-of-range values surface as
  // -32602. Engine defaults 0（1.6.1 行為）。
  monthly_expansion_rate: z.number().min(0).max(1).optional(),
  monthly_contraction_rate: z.number().min(0).max(1).optional(),
  fixed_costs_monthly: z.number().positive().optional()
});
export type FinancialSimulatorInput = z.infer<typeof financialSimulatorInput>;

/** bm_simulation_run (Skill 4). Review Focus: arpu/cac <= 0 rejected here so the
 *  handler surfaces JSON-RPC -32602 instead of computing nonsense.
 *  Task 9 carry-over M-4: months capped at 1200 (100 years) so a hostile
 *  caller cannot request an unbounded simulation loop.
 *  Task 9b: optional initial_customers (non-negative integer) overrides the
 *  30%-of-cash launch-cohort seed; 0 is a valid degenerate seed.
 *  v1.2 Task 1: optional fundraising_threshold_mode (fixed_opex | total_outflow)
 *  and fundraising_warning_months (integer ≥ 1); invalid values surface as
 *  -32602 via the zod path — the engine adds no new error codes.
 *  v1.2 Task 2: optional session_handle — when provided, a successful run
 *  caches params/result into the session and touches it; absent, the tool
 *  stays fully stateless (v1.1 behavior).
 *  v1.7 (bm-req-nrr): optional monthly_expansion_rate / monthly_contraction_rate
 *  (0..1, engine default 0) feeding the MRR cash-flow term and the NRR
 *  benchmark (財務機制 §二.4)。 */
export const simulationRunInput = z.object({
  session_handle: z.string().optional(),
  cac: z.number().positive(),
  arpu: z.number().positive(),
  monthly_churn_rate: z.number().min(0).max(1),
  fixed_opex_monthly: z.number().min(0),
  starting_cash: z.number().positive(),
  months: z.number().int().min(1).max(1200).default(36),
  initial_customers: z.number().int().min(0).optional(),
  fundraising_threshold_mode: z
    .literal(["fixed_opex", "total_outflow"])
    .optional(),
  fundraising_warning_months: z.number().int().min(1).max(1200).optional(),
  monthly_expansion_rate: z.number().min(0).max(1).optional(),
  monthly_contraction_rate: z.number().min(0).max(1).optional()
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
  trials: z.number().int().positive().max(100000).default(1000),
  /** v1.8 (bm-req-tool-sensitivity): explicit seed — pass-through to the
   *  engine; omitted = time-seeded (behavioral identity with v1.7). */
  seed: z.number().int().optional(),
  /** v1.8 (bm-req-tool-sensitivity): optional overrides for the financial
   *  params the schema otherwise pins to engine defaults (arpu 100, opex
   *  25000, starting_cash 100000, months 36). Constraints mirror
   *  simulationRunInput; omitted = engine defaults (behavioral identity). */
  base: z
    .object({
      arpu: z.number().positive().optional(),
      fixed_opex_monthly: z.number().min(0).optional(),
      starting_cash: z.number().positive().optional(),
      months: z.number().int().min(1).max(1200).optional()
    })
    .optional()
});
export type SensitivityInput = z.infer<typeof sensitivityInput>;

/** v1.8 (bm-req-cash-percentiles): { low, high } sampling bounds for one
 *  cash variable. Non-churn cash variables follow rangeTuple's positive
 *  convention (0 < low < high); churn is bounded to the rate domain
 *  (0 ≤ low < high ≤ 1). Invalid ranges surface as -32602 at parse time
 *  (same carry-over I-2/M-4 pattern as sensitivityInput). */
const positiveCashRange = z
  .object({ low: z.number(), high: z.number() })
  .refine((r) => r.low > 0 && r.low < r.high, "range must satisfy 0 < low < high");
const churnCashRange = z
  .object({ low: z.number(), high: z.number() })
  .refine(
    (r) => r.low >= 0 && r.low < r.high && r.high <= 1,
    "churn range must satisfy 0 ≤ low < high ≤ 1"
  );

/** bm_cash_percentiles (v1.8 T5, bm-req-cash-percentiles): pure explicit
 *  params (design §5-7) — no session_handle. Parameters WITH a
 *  variable_ranges entry are uniformly sampled per trial; parameters WITHOUT
 *  one stay fixed at the explicit baseline value. Optional seed makes the
 *  sampling deterministic (omitted = time-seeded, same production behavior
 *  as bm_sensitivity_analysis). */
export const cashPercentilesInput = z.object({
  cac: z.number().positive(),
  arpu: z.number().positive(),
  monthly_churn_rate: z.number().min(0).max(1),
  fixed_opex_monthly: z.number().min(0),
  starting_cash: z.number().positive(),
  months: z.number().int().min(1).max(1200).default(36),
  monthly_expansion_rate: z.number().min(0).max(1).optional(),
  monthly_contraction_rate: z.number().min(0).max(1).optional(),
  variable_ranges: z
    .object({
      cac: positiveCashRange.optional(),
      arpu: positiveCashRange.optional(),
      churn: churnCashRange.optional(),
      opex: positiveCashRange.optional()
    })
    .optional(),
  trials: z.number().int().positive().max(100000).default(1000),
  seed: z.number().int().optional()
});
export type CashPercentilesInput = z.infer<typeof cashPercentilesInput>;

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

/** bm_canvas_render (v1.1 Task 3): render the session canvas as an SVG document. */
export const canvasRenderInput = z.object({
  session_handle: z.string()
});
export type CanvasRenderInput = z.infer<typeof canvasRenderInput>;

/** bm_canvas_snapshot (v1.2 Task 2): take a named deep-copy snapshot of the
 *  session canvas. Same label overwrites the previous snapshot. */
export const canvasSnapshotInput = z.object({
  session_handle: z.string(),
  snapshot_label: z.string(),
  description: z.string().optional()
});
export type CanvasSnapshotInput = z.infer<typeof canvasSnapshotInput>;

/** bm_canvas_rollback (v1.2 Task 2): restore the session canvas from a named
 *  snapshot. Unknown label surfaces 4002 Snapshot_NotFound from the handler. */
export const canvasRollbackInput = z.object({
  session_handle: z.string(),
  snapshot_label: z.string()
});
export type CanvasRollbackInput = z.infer<typeof canvasRollbackInput>;

/** bm_report_generate (v1.1 Task 4): generate the single-file HTML report
 *  (embedded SVG canvas, inline CSS, A4 print-ready) for the session. */
export const reportGenerateInput = z.object({
  session_handle: z.string()
});
export type ReportGenerateInput = z.infer<typeof reportGenerateInput>;

/** bm_report_finalize (v1.1 Task 4): lock the generated report. */
export const reportFinalizeInput = z.object({
  session_handle: z.string()
});
export type ReportFinalizeInput = z.infer<typeof reportFinalizeInput>;

/** v1.2 Task 5 (brief Step 2): one composite revenue stream definition.
 *  PLATFORM_TAKE_RATE streams must carry both gmv_per_user_monthly and
 *  take_rate (brief: missing fields ⇒ -32602) — enforced by the refine. */
export const revenueStreamSchema = z.object({
  name: z.string().min(1),
  stream_type: z.enum(["SUBSCRIPTION", "PLATFORM_TAKE_RATE", "ADD_ON", "PAY_PER_USE"]),
  arpu: z.number().min(0).optional(),
  gmv_per_user_monthly: z.number().min(0).optional(),
  take_rate: z.number().min(0).max(1).optional(),
  monthly_churn_rate: z.number().min(0).max(1).optional()
}).refine(
  (stream) =>
    stream.stream_type !== "PLATFORM_TAKE_RATE" ||
    (stream.gmv_per_user_monthly !== undefined && stream.take_rate !== undefined),
  "PLATFORM_TAKE_RATE stream requires gmv_per_user_monthly and take_rate"
);

/** v1.2 Task 5 (brief Step 2): bm_multi_revenue_simulation input. */
export const multiRevenueInput = z.object({
  session_handle: z.string(),
  starting_cash: z.number().positive(),
  fixed_opex_monthly: z.number().min(0),
  months: z.number().int().min(1).max(1200).default(36),
  shared_cac: z.number().positive().optional(),
  revenue_streams: z
    .array(revenueStreamSchema)
    .min(1)
    .refine(
      (streams) => new Set(streams.map((s) => s.name)).size === streams.length,
      "revenue stream names must be unique"
    )
});

export type RevenueStreamInput = z.infer<typeof revenueStreamSchema>;
export type MultiRevenueInput = z.infer<typeof multiRevenueInput>;

/** v1.2 Task 6 (brief Step 2): pitch deck target audience enum. */
export const PITCH_DECK_AUDIENCES = [
  "VC_SEED",
  "VC_SERIES_A",
  "ANGEL_INVESTOR",
  "CORPORATE_BOARD"
] as const;
export type PitchDeckAudience = (typeof PITCH_DECK_AUDIENCES)[number];

/** v1.2 Task 6 (brief Step 2): bm_pitch_deck_generate input.
 *  use_of_funds_breakdown values are non-negative; the engine renders a
 *  value ≤ 1 as a percentage share and > 1 as an absolute NT$ amount
 *  (see useOfFundsBullets in src/engine/pitch_deck.ts). */
export const pitchDeckInput = z.object({
  session_handle: z.string(),
  target_audience: z.enum(PITCH_DECK_AUDIENCES),
  ask_amount: z.number().positive().optional(),
  use_of_funds_breakdown: z.record(z.string(), z.number().nonnegative()).optional()
});
export type PitchDeckInput = z.infer<typeof pitchDeckInput>;

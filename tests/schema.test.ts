import { describe, it, expect } from "vitest";
import {
  BLOCK_KEYS,
  CANVAS_ACTIONS,
  CATEGORIES,
  CVC_STAGES,
  EPICENTERS,
  SCENARIO_TYPES,
  PRICING_MODELS,
  canvasCreateInput,
  canvasItemSchema,
  updateBlockInput,
  patternSearchInput,
  patternRecombineInput,
  decouplingAnalysisInput,
  epicenterIdeationInput,
  scenarioStressTestInput,
  compositeStressInput,
  financialSimulatorInput,
  simulationRunInput,
  sensitivityInput,
  feedbackLoopInput,
  hypothesisMatrixInput,
  storyboardNarrativeInput
} from "../src/schema/bm_schemas.js";

describe("enum constants (exact values and lengths)", () => {
  it("BLOCK_KEYS has exactly the 9 Global-Constraint keys, cost structure distinct", () => {
    expect(BLOCK_KEYS).toEqual([
      "CUSTOMER_SEGMENTS",
      "VALUE_PROPOSITION",
      "CHANNELS",
      "CUSTOMER_RELATIONSHIPS",
      "REVENUE_STREAMS",
      "KEY_RESOURCES",
      "KEY_ACTIVITIES",
      "KEY_PARTNERS",
      "COST_STRUCTURE"
    ]);
    expect(BLOCK_KEYS).toHaveLength(9);
  });

  it("CANVAS_ACTIONS has exactly ADD, REPLACE_ALL, REMOVE", () => {
    expect(CANVAS_ACTIONS).toEqual(["ADD", "REPLACE_ALL", "REMOVE"]);
  });

  it("CATEGORIES has exactly Revenue, Platform, Operation, Strategy, ALL", () => {
    expect(CATEGORIES).toEqual(["Revenue", "Platform", "Operation", "Strategy", "ALL"]);
  });

  it("CVC_STAGES has exactly the 5 decoupling stages", () => {
    expect(CVC_STAGES).toEqual(["Evaluate", "Choose", "Pay", "Use", "Dispose"]);
  });

  it("EPICENTERS has exactly 5 values incl. Multiple-epicenter-driven", () => {
    expect(EPICENTERS).toHaveLength(5);
    expect(EPICENTERS).toEqual([
      "Resource-driven",
      "Offer-driven",
      "Customer-driven",
      "Finance-driven",
      "Multiple-epicenter-driven"
    ]);
  });

  it("SCENARIO_TYPES has exactly 6 UPPER_SNAKE_CASE values incl. DECOUPLING_BREACH", () => {
    expect(SCENARIO_TYPES).toHaveLength(6);
    expect(SCENARIO_TYPES).toEqual([
      "COMPETITOR_PRICE_WAR",
      "SUPPLY_CHAIN_SHOCK",
      "CUSTOMER_CHURN_SPIKE",
      "REGULATORY_RESTRICTION",
      "FREE_SUBSTITUTE_LAUNCH",
      "DECOUPLING_BREACH"
    ]);
  });

  it("PRICING_MODELS has exactly 4 values", () => {
    expect(PRICING_MODELS).toEqual([
      "Subscription",
      "Pay-per-use",
      "Transaction-fee",
      "Freemium"
    ]);
  });
});

describe("canvasCreateInput", () => {
  it("requires title and industry, initial_value_proposition optional", () => {
    expect(
      canvasCreateInput.parse({ title: "T", industry: "I" })
    ).toMatchObject({ title: "T", industry: "I" });
    expect(
      canvasCreateInput.parse({
        title: "T",
        industry: "I",
        initial_value_proposition: "V"
      })
    ).toMatchObject({ initial_value_proposition: "V" });
    expect(() => canvasCreateInput.parse({ title: "T" })).toThrow();
    expect(() => canvasCreateInput.parse({ industry: "I" })).toThrow();
  });
});

describe("canvasItemSchema", () => {
  it("requires text; id/tags/link_to_block_id optional", () => {
    expect(canvasItemSchema.parse({ text: "t" }).text).toBe("t");
    expect(
      canvasItemSchema.parse({
        id: "550e8400-e29b-41d4-a716-446655440000",
        text: "t",
        tags: ["a"],
        link_to_block_id: "other-item"
      })
    ).toMatchObject({
      id: "550e8400-e29b-41d4-a716-446655440000",
      tags: ["a"],
      link_to_block_id: "other-item"
    });
  });

  it("rejects a non-uuid id and a missing/non-string text", () => {
    expect(() => canvasItemSchema.parse({ text: "t", id: "not-a-uuid" })).toThrow();
    expect(() => canvasItemSchema.parse({})).toThrow();
    expect(() => canvasItemSchema.parse({ text: 123 })).toThrow();
  });
});

describe("updateBlockInput", () => {
  const valid = {
    session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
    block_name: "CUSTOMER_SEGMENTS",
    action: "ADD",
    items: [{ text: "x" }]
  };

  it("accepts a valid uppercase block key, action and item array", () => {
    expect(updateBlockInput.parse(valid)).toMatchObject(valid);
  });

  it("rejects legacy snake_case and shorthand block names", () => {
    expect(() =>
      updateBlockInput.parse({ ...valid, block_name: "customer_segments" })
    ).toThrow();
    expect(() =>
      updateBlockInput.parse({ ...valid, block_name: "CS" })
    ).toThrow();
  });

  it("rejects an unknown action", () => {
    expect(() => updateBlockInput.parse({ ...valid, action: "MERGE" })).toThrow();
  });

  it("rejects a non-array items field", () => {
    expect(() => updateBlockInput.parse({ ...valid, items: "nope" })).toThrow();
  });
});

describe("patternSearchInput", () => {
  it("accepts an empty object (every field optional)", () => {
    expect(patternSearchInput.parse({})).toBeTruthy();
  });

  it("accepts valid query/category/decoupling_stage combos", () => {
    expect(
      patternSearchInput.parse({
        query: "freemium",
        category: "Revenue",
        decoupling_stage: "Pay"
      })
    ).toMatchObject({ category: "Revenue", decoupling_stage: "Pay" });
  });

  it("rejects unknown category or stage values", () => {
    expect(() => patternSearchInput.parse({ category: "Foo" })).toThrow();
    expect(() => patternSearchInput.parse({ decoupling_stage: "Buy" })).toThrow();
  });
});

describe("patternRecombineInput", () => {
  const base = {
    session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
    base_pattern_ids: ["p1", "p2"]
  };

  it("accepts 2 or 3 base pattern ids and optional innovation_goal", () => {
    expect(patternRecombineInput.parse(base)).toMatchObject(base);
    expect(
      patternRecombineInput.parse({
        ...base,
        base_pattern_ids: ["p1", "p2", "p3"],
        innovation_goal: "g"
      })
    ).toMatchObject({ innovation_goal: "g" });
  });

  it("rejects fewer than 2 or more than 3 base pattern ids", () => {
    expect(() =>
      patternRecombineInput.parse({ ...base, base_pattern_ids: ["p1"] })
    ).toThrow();
    expect(() =>
      patternRecombineInput.parse({
        ...base,
        base_pattern_ids: ["p1", "p2", "p3", "p4"]
      })
    ).toThrow();
  });
});

describe("decouplingAnalysisInput", () => {
  const valid = {
    session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
    industry_cvc_steps: [
      { stage: "Evaluate", activity_name: "research vendors", cost_type: "Time" }
    ]
  };

  it("accepts steps with stage/activity_name/cost_type", () => {
    expect(decouplingAnalysisInput.parse(valid)).toMatchObject(valid);
  });

  it("rejects unknown stage or cost_type values", () => {
    expect(() =>
      decouplingAnalysisInput.parse({
        ...valid,
        industry_cvc_steps: [
          { stage: "Buy", activity_name: "x", cost_type: "Time" }
        ]
      })
    ).toThrow();
    expect(() =>
      decouplingAnalysisInput.parse({
        ...valid,
        industry_cvc_steps: [
          { stage: "Evaluate", activity_name: "x", cost_type: "Money" }
        ]
      })
    ).toThrow();
  });

  it("requires all three fields on every step", () => {
    expect(() =>
      decouplingAnalysisInput.parse({
        ...valid,
        industry_cvc_steps: [{ activity_name: "x", cost_type: "Time" }]
      })
    ).toThrow();
  });
});

describe("epicenterIdeationInput", () => {
  it("accepts every one of the 5 epicenter values", () => {
    for (const epicenter of EPICENTERS) {
      expect(
        epicenterIdeationInput.parse({
          session_handle: "h",
          epicenter
        })
      ).toMatchObject({ epicenter });
    }
  });

  it("requires epicenter; constraints optional", () => {
    expect(() => epicenterIdeationInput.parse({ session_handle: "h" })).toThrow();
    expect(
      epicenterIdeationInput.parse({
        session_handle: "h",
        epicenter: EPICENTERS[0],
        constraints: ["c"]
      })
    ).toMatchObject({ constraints: ["c"] });
  });
});

describe("scenarioStressTestInput", () => {
  it("accepts every one of the 6 scenario types", () => {
    for (const scenario_type of SCENARIO_TYPES) {
      expect(
        scenarioStressTestInput.parse({ session_handle: "h", scenario_type })
      ).toMatchObject({ scenario_type });
    }
  });

  it("rejects an unknown scenario type", () => {
    expect(() =>
      scenarioStressTestInput.parse({ session_handle: "h", scenario_type: "Scorched_Earth" })
    ).toThrow();
  });

  it("accepts severity 1..5, rejects out-of-range", () => {
    expect(
      scenarioStressTestInput.parse({
        session_handle: "h",
        scenario_type: SCENARIO_TYPES[0],
        severity: 5
      })
    ).toMatchObject({ severity: 5 });
    expect(() =>
      scenarioStressTestInput.parse({
        session_handle: "h",
        scenario_type: SCENARIO_TYPES[0],
        severity: 6
      })
    ).toThrow();
    expect(() =>
      scenarioStressTestInput.parse({
        session_handle: "h",
        scenario_type: SCENARIO_TYPES[0],
        severity: 0
      })
    ).toThrow();
  });
});

describe("financialSimulatorInput", () => {
  it("requires session_handle and pricing_model; financial inputs optional", () => {
    expect(
      financialSimulatorInput.parse({ session_handle: "h", pricing_model: "Subscription" })
    ).toMatchObject({ pricing_model: "Subscription" });
    expect(
      financialSimulatorInput.parse({
        session_handle: "h",
        pricing_model: "Pay-per-use",
        estimated_cac: 10,
        estimated_arpu: 5,
        monthly_churn_rate: 0.02,
        fixed_costs_monthly: 100
      })
    ).toMatchObject({ estimated_cac: 10, monthly_churn_rate: 0.02 });
    expect(() => financialSimulatorInput.parse({ pricing_model: "Subscription" })).toThrow();
    expect(() =>
      financialSimulatorInput.parse({ session_handle: "h", pricing_model: "Random" })
    ).toThrow();
  });

  it("rejects non-positive cac/arpu/fixed costs (Task 7 carryover, Review Focus #4)", () => {
    const base = { session_handle: "h", pricing_model: "Subscription" };
    expect(() =>
      financialSimulatorInput.parse({ ...base, estimated_cac: 0 })
    ).toThrow();
    expect(() =>
      financialSimulatorInput.parse({ ...base, estimated_cac: -5 })
    ).toThrow();
    expect(() =>
      financialSimulatorInput.parse({ ...base, estimated_arpu: 0 })
    ).toThrow();
    expect(() =>
      financialSimulatorInput.parse({ ...base, fixed_costs_monthly: 0 })
    ).toThrow();
  });

  it("bounds monthly_churn_rate to 0..1 while keeping churn = 0 legal", () => {
    const base = { session_handle: "h", pricing_model: "Subscription" };
    expect(
      financialSimulatorInput.parse({ ...base, monthly_churn_rate: 0 })
        .monthly_churn_rate
    ).toBe(0);
    expect(
      financialSimulatorInput.parse({ ...base, monthly_churn_rate: 1 })
        .monthly_churn_rate
    ).toBe(1);
    expect(() =>
      financialSimulatorInput.parse({ ...base, monthly_churn_rate: -0.1 })
    ).toThrow();
    expect(() =>
      financialSimulatorInput.parse({ ...base, monthly_churn_rate: 1.5 })
    ).toThrow();
  });
});

describe("compositeStressInput (v1.2 hygiene: finite correlation_multiplier)", () => {
  const base = {
    session_handle: "h",
    scenarios: [
      { scenario_type: "COMPETITOR_PRICE_WAR", severity: 3 },
      { scenario_type: "CUSTOMER_CHURN_SPIKE", severity: 3 }
    ]
  };

  it("accepts a finite positive correlation_multiplier", () => {
    expect(
      compositeStressInput.parse({ ...base, correlation_multiplier: 1.2 })
        .correlation_multiplier
    ).toBe(1.2);
  });

  it("rejects non-finite correlation_multiplier", () => {
    expect(() =>
      compositeStressInput.parse({ ...base, correlation_multiplier: Infinity })
    ).toThrow();
  });
});

describe("simulationRunInput", () => {
  const valid = {
    cac: 100,
    arpu: 50,
    monthly_churn_rate: 0.05,
    fixed_opex_monthly: 1000,
    starting_cash: 100_000
  };

  it("defaults months to 36", () => {
    expect(simulationRunInput.parse(valid)).toEqual({ ...valid, months: 36 });
  });

  it("honours an explicit months value", () => {
    expect(simulationRunInput.parse({ ...valid, months: 12 }).months).toBe(12);
  });

  it("rejects arpu <= 0 (Review Focus: -32602 validation)", () => {
    expect(() => simulationRunInput.parse({ ...valid, arpu: -1 })).toThrow();
    expect(() => simulationRunInput.parse({ ...valid, arpu: 0 })).toThrow();
  });

  it("rejects cac <= 0 and negative starting_cash", () => {
    expect(() => simulationRunInput.parse({ ...valid, cac: -1 })).toThrow();
    expect(() => simulationRunInput.parse({ ...valid, cac: 0 })).toThrow();
    expect(() => simulationRunInput.parse({ ...valid, starting_cash: -5 })).toThrow();
  });

  it("rejects churn outside 0..1", () => {
    expect(() => simulationRunInput.parse({ ...valid, monthly_churn_rate: -0.1 })).toThrow();
    expect(() => simulationRunInput.parse({ ...valid, monthly_churn_rate: 1.5 })).toThrow();
  });

  it("allows fixed_opex_monthly of exactly 0 but rejects negatives", () => {
    expect(simulationRunInput.parse({ ...valid, fixed_opex_monthly: 0 }).fixed_opex_monthly).toBe(0);
    expect(() => simulationRunInput.parse({ ...valid, fixed_opex_monthly: -1 })).toThrow();
  });

  it("requires all five financial fields", () => {
    expect(() => simulationRunInput.parse({ cac: 100 })).toThrow();
  });

  it("caps months at 1200 (Task 9 carry-over M-4)", () => {
    expect(simulationRunInput.parse({ ...valid, months: 1200 }).months).toBe(1200);
    expect(() => simulationRunInput.parse({ ...valid, months: 1201 })).toThrow();
  });

  it("accepts optional initial_customers ≥ 0 (Task 9b)", () => {
    expect(
      simulationRunInput.parse({ ...valid, initial_customers: 200 })
        .initial_customers
    ).toBe(200);
    expect(
      simulationRunInput.parse({ ...valid, initial_customers: 0 })
        .initial_customers
    ).toBe(0);
    expect(simulationRunInput.parse(valid).initial_customers).toBeUndefined();
  });

  it("rejects negative or non-integer initial_customers (Task 9b)", () => {
    expect(() =>
      simulationRunInput.parse({ ...valid, initial_customers: -1 })
    ).toThrow();
    expect(() =>
      simulationRunInput.parse({ ...valid, initial_customers: 1.5 })
    ).toThrow();
  });

  it("caps fundraising_warning_months at 1200 (v1.2 final-review hygiene)", () => {
    expect(
      simulationRunInput.parse({ ...valid, fundraising_warning_months: 1200 })
        .fundraising_warning_months
    ).toBe(1200);
    expect(() =>
      simulationRunInput.parse({ ...valid, fundraising_warning_months: 1201 })
    ).toThrow();
  });
});

describe("sensitivityInput", () => {
  const ranges = { cac: [100, 200], churn: [0.01, 0.1] };

  it("defaults trials to 1000", () => {
    expect(sensitivityInput.parse({ variable_ranges: ranges })).toEqual({
      variable_ranges: ranges,
      trials: 1000
    });
  });

  it("honours an explicit trials value", () => {
    expect(sensitivityInput.parse({ variable_ranges: ranges, trials: 500 }).trials).toBe(500);
  });

  it("requires both cac and churn ranges as number tuples", () => {
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: [100, 200] } })
    ).toThrow();
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: "x", churn: [0, 1] } })
    ).toThrow();
  });

  it("rejects inverted, equal or non-positive ranges (Task 9 carry-over I-2)", () => {
    // inverted: lo > hi
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: [200, 100], churn: [0.01, 0.1] } })
    ).toThrow();
    // equal bounds: lo must be strictly below hi
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: [100, 100], churn: [0.01, 0.1] } })
    ).toThrow();
    // non-positive lower bound
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: [-100, 200], churn: [0.01, 0.1] } })
    ).toThrow();
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: [0, 200], churn: [0.01, 0.1] } })
    ).toThrow();
    // churn bound likewise
    expect(() =>
      sensitivityInput.parse({ variable_ranges: { cac: [100, 200], churn: [0.1, 0.01] } })
    ).toThrow();
    // strictly positive, ordered ranges still pass
    expect(
      sensitivityInput.parse({ variable_ranges: { cac: [0.01, 0.5], churn: [0.01, 0.1] } })
    ).toMatchObject({ variable_ranges: { cac: [0.01, 0.5], churn: [0.01, 0.1] } });
  });

  it("caps trials at 100000 (Task 9 carry-over M-4)", () => {
    expect(sensitivityInput.parse({ variable_ranges: ranges, trials: 100000 }).trials).toBe(100000);
    expect(() =>
      sensitivityInput.parse({ variable_ranges: ranges, trials: 100001 })
    ).toThrow();
  });
});

describe("feedbackLoopInput", () => {
  const valid = {
    session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
    results: { payback_months: 18, monthly_churn_rate: 0.15, runway_months: 4 }
  };

  it("accepts session_handle plus quantitative results", () => {
    expect(feedbackLoopInput.parse(valid)).toMatchObject(valid);
  });

  it("requires results and rejects negative runway", () => {
    expect(() => feedbackLoopInput.parse({ session_handle: "h" })).toThrow();
    expect(() =>
      feedbackLoopInput.parse({
        ...valid,
        results: { ...valid.results, runway_months: -1 }
      })
    ).toThrow();
  });

  it("rejects negative payback_months but allows 0 (Task 9 carry-over M-3)", () => {
    expect(() =>
      feedbackLoopInput.parse({
        ...valid,
        results: { ...valid.results, payback_months: -1 }
      })
    ).toThrow();
    expect(
      feedbackLoopInput.parse({
        ...valid,
        results: { ...valid.results, payback_months: 0 }
      }).results.payback_months
    ).toBe(0);
  });
});

describe("hypothesisMatrixInput", () => {
  it("requires only session_handle", () => {
    expect(hypothesisMatrixInput.parse({ session_handle: "h" })).toMatchObject({
      session_handle: "h"
    });
    expect(() => hypothesisMatrixInput.parse({})).toThrow();
  });
});

describe("storyboardNarrativeInput", () => {
  it("accepts the 3 narrative perspectives", () => {
    for (const perspective of [
      "Customer_Journey",
      "Investor_Pitch",
      "Internal_Alignment"
    ]) {
      expect(
        storyboardNarrativeInput.parse({ session_handle: "h", perspective })
      ).toMatchObject({ perspective });
    }
  });

  it("rejects an unknown perspective (Review Focus: zod error, Task 8)", () => {
    expect(() =>
      storyboardNarrativeInput.parse({ session_handle: "h", perspective: "Nope" })
    ).toThrow();
  });
});

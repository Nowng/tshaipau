import { describe, expect, it } from "vitest";
import { generatePitchDeck } from "../src/engine/pitch_deck.js";
import { createSession, getSession } from "../src/engine/session.js";
import { runSimulation } from "../src/engine/monte_carlo.js";
import { multiRevenueSimulation } from "../src/engine/revenue_streams.js";
import type { Canvas } from "../src/engine/session.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createServer } from "../src/server.js";

const DEGRADE_HINT = "提示：建議先呼叫 bm_simulation_run 執行財務模擬以取得精確數值";
const RUNWAY_PARAMS = {
  starting_cash: 30_000,
  fixed_opex_monthly: 2_500,
  cac: 80,
  arpu: 15,
  monthly_churn_rate: 0.08
};

function makeCanvas(): Canvas {
  return {
    canvas_id: "bmcv_test0-0000-4000-8000-000000000001",
    session_handle: "bmsess_test",
    metadata: { title: "測試智慧咖啡機", industry: "SaaS", version: 1, updated_at: 1 },
    blocks: {
      CUSTOMER_SEGMENTS: [
        { text: "中小學現場準備午餐的老師" },
        { text: "都會上班族" }
      ],
      VALUE_PROPOSITION: [
        { text: "三分鐘完成一份健康午餐" },
        { text: "每日自動推薦菜單" }
      ],
      CHANNELS: [{ text: "社群分銷" }],
      CUSTOMER_RELATIONSHIPS: [{ text: "會員制長期訂閱" }],
      REVENUE_STREAMS: [{ text: "訂閱月費 499 元" }],
      KEY_RESOURCES: [{ text: "中央廚房" }],
      KEY_ACTIVITIES: [],
      KEY_PARTNERS: [{ text: "在地小農直送" }],
      COST_STRUCTURE: [{ text: "食材與物流成本" }]
    }
  };
}

function newSession(): string {
  const handle = createSession();
  getSession(handle)!.canvas = makeCanvas();
  return handle;
}

async function connectTestClient() {
  const server = createServer();
  const client = new Client({ name: "pitch-deck-test", version: "0.0.0" });
  const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  await client.request(
    {
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "pitch-deck-test", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { server, client };
}

function structured(result: unknown): Record<string, unknown> {
  return (result as { structuredContent: Record<string, unknown> }).structuredContent;
}

describe("generatePitchDeck 引擎", () => {
  it("滿填 canvas ＋有模擬快取 → 10 頁、每頁 ≥1 bullet、slide 4 含 financial_evidence、slide 10 含 ask 敘事與 speaker_notes", () => {
    const handle = newSession();
    const session = getSession(handle)!;
    const simParams = { ...RUNWAY_PARAMS };
    const simResult = runSimulation(simParams);
    session.last_simulation_params = simParams;
    session.last_simulation_result = simResult;

    const deck = generatePitchDeck(session, {
      target_audience: "VC_SEED",
      ask_amount: 15_000_000,
      use_of_funds_breakdown: { R_and_D: 0.4, Marketing: 0.35, OPEX: 0.25 }
    });

    expect(deck.slides).toHaveLength(10);
    expect(deck.slides.map((s) => s.slide_number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const slide of deck.slides) {
      expect(slide.key_bullets.length).toBeGreaterThanOrEqual(1);
    }

    // slide 4 = Business Model: carries the cached financial evidence
    const s4 = deck.slides[3];
    expect(s4.financial_evidence).toBeDefined();
    expect(s4.financial_evidence!.ltv_cac).toBeCloseTo(2.3, 5);
    expect(s4.financial_evidence!.payback_months).toBeCloseTo(5.3, 5);

    // slide 10 = The Ask: ask_amount narrative + speaker_notes
    const s10 = deck.slides[9];
    expect(s10.key_bullets.some((b) => b.includes("1,500 萬"))).toBe(true);
    expect(s10.key_bullets.some((b) => b.includes("40%"))).toBe(true);
    expect(s10.speaker_notes).toBeTruthy();
    // cached runway narrative (recommended_fundraising_month = 9)
    expect(s10.key_bullets.some((b) => b.includes("9"))).toBe(true);

    expect(deck.pptx_export_ready_data).toEqual({ recommended_template: "zh-tw-pitch-standard", total_slides: 10 });
  });

  it("無快取 → 降級 placeholder＋提示字串、不拋錯", () => {
    const handle = newSession();
    const session = getSession(handle)!;
    const deck = generatePitchDeck(session, { target_audience: "ANGEL_INVESTOR" });
    expect(deck.slides).toHaveLength(10);
    for (const slide of deck.slides) {
      expect(slide.key_bullets.length).toBeGreaterThanOrEqual(1);
    }
    expect(deck.slides[3].financial_evidence).toBeUndefined();
    const allBullets = deck.slides.flatMap((s) => s.key_bullets);
    expect(allBullets.some((b) => b.includes(DEGRADE_HINT))).toBe(true);
    expect(allBullets.some((b) => b.includes("待補"))).toBe(true);
  });

  it("只有 last_simulation_params 而無 result → 同降級處理", () => {
    const handle = newSession();
    const session = getSession(handle)!;
    session.last_simulation_params = { ...RUNWAY_PARAMS };
    const deck = generatePitchDeck(session, { target_audience: "VC_SEED" });
    expect(deck.slides[3].financial_evidence).toBeUndefined();
    expect(deck.slides.flatMap((s) => s.key_bullets).some((b) => b.includes(DEGRADE_HINT))).toBe(true);
  });

  it("union 快取變體（multi-revenue 結果）→ slide 4 evidence 用 blended_metrics", () => {
    const handle = newSession();
    const session = getSession(handle)!;
    const multiInput = {
      starting_cash: 50_000,
      fixed_opex_monthly: 5_000,
      shared_cac: 100,
      revenue_streams: [
        { name: "訂閱", stream_type: "SUBSCRIPTION" as const, arpu: 30, monthly_churn_rate: 0.05 }
      ]
    };
    const multiResult = multiRevenueSimulation(multiInput);
    session.last_simulation_params = multiInput;
    session.last_simulation_result = multiResult;
    const deck = generatePitchDeck(session, { target_audience: "VC_SEED" });
    expect(deck.slides[3].financial_evidence!.ltv_cac).toBeCloseTo(6, 5);
  });

  it("presentation_title 含 canvas metadata.title＋audience 標籤；不同 audience 內容不同", () => {
    const handle = newSession();
    const session = getSession(handle)!;
    const seed = generatePitchDeck(session, { target_audience: "VC_SEED" });
    expect(seed.presentation_title).toContain("測試智慧咖啡機");
    expect(seed.presentation_title).toContain("種子輪");
    const seriesA = generatePitchDeck(session, { target_audience: "VC_SERIES_A" });
    expect(seriesA.presentation_title).toContain("測試智慧咖啡機");
    expect(seed.slides[0].key_bullets).not.toEqual(seriesA.slides[0].key_bullets);
    expect(seriesA.slides[0].speaker_notes).toContain("Series A");
  });

  it("source_canvas_blocks 標記來源格", () => {
    const handle = newSession();
    const session = getSession(handle)!;
    const deck = generatePitchDeck(session, { target_audience: "CORPORATE_BOARD" });
    expect(deck.slides[1].source_canvas_blocks).toEqual(["VALUE_PROPOSITION"]);
    expect(deck.slides[4].source_canvas_blocks).toEqual(["REVENUE_STREAMS", "COST_STRUCTURE"]);
  });
});

describe("bm_pitch_deck_generate 工具", () => {
  it("happy path：canvas session → structuredContent 10 頁", async () => {
    const { server, client } = await connectTestClient();
    try {
      const created = structured(
        await client.callTool({
          name: "bm_canvas_create",
          arguments: { title: "測試智慧咖啡機", industry: "餐飲" }
        })
      );
      const sessionHandle = created.session_handle as string;
      const result = await client.callTool({
        name: "bm_pitch_deck_generate",
        arguments: { session_handle: sessionHandle, target_audience: "VC_SEED", ask_amount: 15_000_000 }
      });
      const data = structured(result);
      expect(data.status).toBe("SUCCESS");
      expect(data.slides).toHaveLength(10);
      expect(data.presentation_title).toContain("測試智慧咖啡機");
      expect(data.session_handle).toBe(sessionHandle);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("無 canvas → 4003", async () => {
    const { server, client } = await connectTestClient();
    try {
      const sessionHandle = createSession();
      await expect(
        client.callTool({ name: "bm_pitch_deck_generate", arguments: { session_handle: sessionHandle, target_audience: "VC_SEED" } })
      ).rejects.toMatchObject({ code: 4003 });
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("未知 session → 4003", async () => {
    const { server, client } = await connectTestClient();
    try {
      await expect(
        client.callTool({
          name: "bm_pitch_deck_generate",
          arguments: { session_handle: "bmsess_00000000-0000-4000-8000-000000000000", target_audience: "VC_SEED" }
        })
      ).rejects.toMatchObject({ code: 4003 });
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("未知 audience → -32602 validation", async () => {
    const { server, client } = await connectTestClient();
    try {
      const sessionHandle = createSession();
      await expect(
        client.callTool({ name: "bm_pitch_deck_generate", arguments: { session_handle: sessionHandle, target_audience: "PRIVATE_EQUITY" } })
      ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    } finally {
      await client.close();
      await server.close();
    }
  });
});

import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createCanvas } from "../src/engine/canvas_manager.js";
import { renderCanvasSvg } from "../src/engine/canvas_svg.js";
import { createSession, getSession, type Canvas } from "../src/engine/session.js";
import type { BLOCK_KEY } from "../src/schema/bm_schemas.js";
import { createServer } from "../src/server.js";

/** Fresh session with an empty canvas attached — mirrors what the
 *  bm_canvas_create tool does (createCanvas + session.canvas = canvas),
 *  since createCanvas itself is pure and does not mutate the session. */
function seededSession(): { handle: string; canvas: Canvas } {
  const handle = createSession();
  const session = getSession(handle);
  if (!session) throw new Error("session not created");
  const canvas = createCanvas(session, { title: "測試專案", industry: "SaaS" });
  session.canvas = canvas;
  return { handle, canvas };
}

/** Assign items directly to a block — renderCanvasSvg is a pure reader of
 *  the Canvas shape, so we bypass updateBlock's integrity audits on purpose. */
function withItems(canvas: Canvas, key: BLOCK_KEY, texts: string[]): Canvas {
  canvas.blocks[key] = texts.map((text, i) => ({ id: `item-${i + 1}`, text }));
  return canvas;
}

/** True when an "&" is NOT part of a well-formed XML entity. */
function hasUnescapedAmpersand(svg: string): boolean {
  return /&(?!#?\w+;)/.test(svg);
}

// ---------------------------------------------------------------------------
// Engine: renderCanvasSvg (pure string renderer)
// ---------------------------------------------------------------------------

describe("renderCanvasSvg", () => {
  it("renders an empty canvas as a valid SVG string with 9 block rects", () => {
    const { canvas } = seededSession();
    const svg = renderCanvasSvg(canvas);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toMatch(/viewBox="[^"]+"/);
    // 9 blocks, all empty → 9 body rects in #eeeeee and 9 title bars in #f5f5f5.
    expect(svg.match(/#eeeeee/g)).toHaveLength(9);
    expect(svg.match(/#f5f5f5/g)).toHaveLength(9);
    expect(svg).not.toContain("#d4edda");
    // No unescaped markup anywhere in the output.
    expect(hasUnescapedAmpersand(svg)).toBe(false);
    expect(svg).not.toContain("<script");
  });

  it("escapes item text containing <script> and & (injection protection)", () => {
    const { canvas } = seededSession();
    withItems(canvas, "VALUE_PROPOSITION", [
      "<script>alert('x&y')</script>",
      "A & B"
    ]);
    const svg = renderCanvasSvg(canvas);
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&amp;");
    expect(svg).not.toContain("<script");
    expect(hasUnescapedAmpersand(svg)).toBe(false);
  });

  it("shows at most 6 items per block and appends the 「⋯ 共 8 項」 marker", () => {
    const { canvas } = seededSession();
    withItems(canvas, "KEY_PARTNERS", [
      "夥伴一",
      "夥伴二",
      "夥伴三",
      "夥伴四",
      "夥伴五",
      "夥伴六",
      "夥伴七",
      "夥伴八"
    ]);
    const svg = renderCanvasSvg(canvas);
    for (const text of ["夥伴一", "夥伴二", "夥伴三", "夥伴四", "夥伴五", "夥伴六"]) {
      expect(svg).toContain(text);
    }
    expect(svg).not.toContain("夥伴七");
    expect(svg).not.toContain("夥伴八");
    expect(svg).toContain("⋯ 共 8 項");
  });

  it("shades has-content blocks #d4edda and keeps empty blocks #eeeeee", () => {
    const { canvas } = seededSession();
    withItems(canvas, "VALUE_PROPOSITION", ["更快地上線"]);
    const svg = renderCanvasSvg(canvas);
    expect(svg.match(/#d4edda/g)).toHaveLength(1);
    expect(svg.match(/#eeeeee/g)).toHaveLength(8);
  });
});

// ---------------------------------------------------------------------------
// Tool level: bm_canvas_render
// ---------------------------------------------------------------------------

describe("bm_canvas_render (tool level)", () => {
  async function connectTestClient() {
    const server = createServer();
    const client = new Client({ name: "test-client", version: "0.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    await client.request(
      {
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "test-client", version: "0.0.0" }
        }
      },
      InitializeResultSchema
    );
    return { server, client };
  }

  it("surfaces JSON-RPC error 4003 for an unknown session handle", async () => {
    const { server, client } = await connectTestClient();
    try {
      await expect(
        client.callTool({
          name: "bm_canvas_render",
          arguments: { session_handle: "bmsess_00000000-0000-0000-0000-000000000000" }
        })
      ).rejects.toMatchObject({ code: 4003 });
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("renders the session canvas as { status, svg, block_counts }", async () => {
    const { handle, canvas } = seededSession();
    withItems(canvas, "KEY_PARTNERS", ["夥伴甲", "夥伴乙"]);
    withItems(canvas, "VALUE_PROPOSITION", ["更快地上線"]);

    const { server, client } = await connectTestClient();
    try {
      const result = await client.callTool({
        name: "bm_canvas_render",
        arguments: { session_handle: handle }
      });
      const structured = result.structuredContent as Record<string, unknown>;
      expect(structured.status).toBe("SUCCESS");
      expect(typeof structured.svg).toBe("string");
      expect((structured.svg as string).startsWith("<svg")).toBe(true);
      expect(structured.block_counts).toEqual({
        CUSTOMER_SEGMENTS: 0,
        VALUE_PROPOSITION: 1,
        CHANNELS: 0,
        CUSTOMER_RELATIONSHIPS: 0,
        REVENUE_STREAMS: 0,
        KEY_RESOURCES: 0,
        KEY_ACTIVITIES: 0,
        KEY_PARTNERS: 2,
        COST_STRUCTURE: 0
      });
    } finally {
      await client.close();
      await server.close();
    }
  });
});
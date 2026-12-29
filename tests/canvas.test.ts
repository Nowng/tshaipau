import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createCanvas, updateBlock } from "../src/engine/canvas_manager.js";
import { ToolError } from "../src/engine/errors.js";
import { createSession, getSession } from "../src/engine/session.js";
import { BLOCK_KEYS } from "../src/schema/bm_schemas.js";
import { createServer } from "../src/server.js";
import { z } from "zod";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Fresh session + empty canvas via the engine (real in-memory store, no mocks). */
function newCanvas(seed?: string) {
  const handle = createSession();
  const session = getSession(handle);
  if (!session) throw new Error("session not created");
  const canvas = createCanvas(session, {
    title: "測試專案",
    industry: "SaaS",
    initial_value_proposition: seed
  });
  return { handle, session, canvas };
}

function expectToolError(code: 4001 | 4002 | 4003, fn: () => unknown): ToolError {
  let caught: unknown;
  try {
    fn();
  } catch (e) {
    caught = e;
  }
  expect(caught, "expected a ToolError to be thrown").toBeInstanceOf(ToolError);
  expect((caught as ToolError).code).toBe(code);
  return caught as ToolError;
}

// ---------------------------------------------------------------------------
// Engine: createCanvas
// ---------------------------------------------------------------------------

describe("createCanvas", () => {
  it("returns a canvas with 9 empty blocks, uuid canvas_id, session handle and spec metadata", () => {
    const { handle, canvas } = newCanvas();
    expect(canvas.canvas_id).toMatch(UUID_RE);
    expect(canvas.session_handle).toBe(handle);
    expect(canvas.metadata.title).toBe("測試專案");
    expect(canvas.metadata.industry).toBe("SaaS");
    expect(canvas.metadata.version).toBe(1);
    expect(new Date(canvas.metadata.updated_at).toISOString()).toBe(canvas.metadata.updated_at);
    expect(Object.keys(canvas.blocks).sort()).toEqual([...BLOCK_KEYS].sort());
    for (const key of BLOCK_KEYS) {
      expect(canvas.blocks[key]).toEqual([]);
    }
  });

  it("seeds the VALUE_PROPOSITION block when initial_value_proposition is given", () => {
    const { canvas } = newCanvas("更快地上線");
    expect(canvas.blocks.VALUE_PROPOSITION).toHaveLength(1);
    const [vp] = canvas.blocks.VALUE_PROPOSITION;
    expect(vp.text).toBe("更快地上線");
    expect(vp.id).toMatch(UUID_RE);
    // other blocks stay empty
    for (const key of BLOCK_KEYS.filter((k) => k !== "VALUE_PROPOSITION")) {
      expect(canvas.blocks[key]).toEqual([]);
    }
  });
});

// ---------------------------------------------------------------------------
// Engine: updateBlock mechanics (CHANNELS carries no audit rule, so these
// tests isolate ADD/REPLACE_ALL/REMOVE behaviour from integrity checks)
// ---------------------------------------------------------------------------

describe("updateBlock mechanics", () => {
  it("ADD appends items, auto-assigning uuid ids and keeping provided ids/tags", () => {
    const { canvas } = newCanvas();
    const result = updateBlock(canvas, "CHANNELS", "ADD", [
      { text: "官網" },
      { id: "ch-fixed", text: "經銷商", tags: ["b2b"] }
    ]);
    expect(canvas.blocks.CHANNELS).toHaveLength(2);
    expect(result).toEqual(canvas.blocks.CHANNELS);
    expect(result[0].id).toMatch(UUID_RE);
    expect(result[0].text).toBe("官網");
    expect(result[1].id).toBe("ch-fixed");
    expect(result[1].tags).toEqual(["b2b"]);
  });

  it("REPLACE_ALL swaps the block contents", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CHANNELS", "ADD", [{ text: "官網" }, { text: "經銷商" }]);
    const result = updateBlock(canvas, "CHANNELS", "REPLACE_ALL", [{ text: "直營" }]);
    expect(result).toHaveLength(1);
    expect(result[0].text).toBe("直營");
    expect(canvas.blocks.CHANNELS).toEqual(result);
  });

  it("REMOVE removes items by id and returns the remaining block", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CHANNELS", "ADD", [{ id: "c1", text: "官網" }, { id: "c2", text: "經銷商" }]);
    const result = updateBlock(canvas, "CHANNELS", "REMOVE", [{ id: "c1", text: "" }]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("c2");
    expect(canvas.blocks.CHANNELS).toEqual(result);
  });

  it("REMOVE of a nonexistent id throws ToolError 4001 and leaves the canvas unchanged", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CHANNELS", "ADD", [{ id: "c1", text: "官網" }]);
    const before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () => updateBlock(canvas, "CHANNELS", "REMOVE", [{ id: "nope", text: "" }]));
    expect(canvas).toEqual(before);
  });
});

// ---------------------------------------------------------------------------
// Engine: integrity audit (3 rules, 框架庫 §一.2) — violations throw 4001 and
// roll the canvas back to its pre-mutation state.
// ---------------------------------------------------------------------------

describe("canvas integrity audit", () => {
  it("rule 1: ADD a VALUE_PROPOSITION item without a CS link on a canvas with no customer segments throws 4001 (canvas unchanged)", () => {
    const { canvas } = newCanvas();
    const before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () =>
      updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ text: "沒有客群的價值主張" }])
    );
    expect(canvas).toEqual(before);
  });

  it("rule 1: ADD a VALUE_PROPOSITION item whose link_to_block_id dangles throws 4001 even when CS items exist", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CUSTOMER_SEGMENTS", "ADD", [{ id: "cs-1", text: "中小企業" }]);
    const before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () =>
      updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ text: "VP", link_to_block_id: "ghost" }])
    );
    expect(canvas).toEqual(before);
  });

  it("rule 1 (STRICT): VALUE_PROPOSITION passes ONLY with an explicit link to a CS item — an unlinked VP throws 4001 even when CS items exist (no shared-canvas fallback)", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CUSTOMER_SEGMENTS", "ADD", [{ id: "cs-1", text: "中小企業" }]);
    // explicit link to a CS item passes
    expect(() =>
      updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ text: "VP-A", link_to_block_id: "cs-1" }])
    ).not.toThrow();
    // Strict rule 1 (plan Global Constraints: "every VP links ≥1 CS"; spec
    // 框架庫 §一.2: 每項 VP 必須明確連結至少一個 CS): an unlinked VP is a
    // violation even though CS items exist; canvas unchanged.
    const before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () =>
      updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ text: "VP-B" }])
    );
    expect(canvas).toEqual(before);
  });

  it("rule 1: a VP-seeded canvas is not frozen — REMOVE of the unlinked seed passes (rule 1 vacuous on an empty VP block), then CS + linked VP work", () => {
    const { canvas } = newCanvas("更快地上線"); // seeded VP has no link; creation is not audited
    const [seed] = canvas.blocks.VALUE_PROPOSITION;
    // Escape path (review finding #1): REMOVE the unlinked seed FIRST — with
    // an empty VP block rule 1 is vacuously satisfied.
    expect(() =>
      updateBlock(canvas, "VALUE_PROPOSITION", "REMOVE", [{ id: seed.id, text: "" }])
    ).not.toThrow();
    expect(canvas.blocks.VALUE_PROPOSITION).toEqual([]);
    expect(() =>
      updateBlock(canvas, "CUSTOMER_SEGMENTS", "ADD", [{ id: "cs-1", text: "中小企業" }])
    ).not.toThrow();
    expect(() =>
      updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ id: "vp-1", text: "VP", link_to_block_id: "cs-1" }])
    ).not.toThrow();
    expect(canvas.blocks.VALUE_PROPOSITION).toHaveLength(1);
  });

  it("rule 2: ADD a REVENUE_STREAMS item without VP+CH support throws 4001 (canvas unchanged)", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CHANNELS", "ADD", [{ id: "ch-1", text: "官網" }]);
    const before = JSON.parse(JSON.stringify(canvas));
    // CH present but VP empty → still a violation
    expectToolError(4001, () =>
      updateBlock(canvas, "REVENUE_STREAMS", "ADD", [{ text: "訂閱費" }])
    );
    expect(canvas).toEqual(before);
    // and with VP present but CH empty → violation too (fresh canvas, seeded via links)
    const c2 = newCanvas().canvas;
    updateBlock(c2, "CUSTOMER_SEGMENTS", "ADD", [{ id: "cs-1", text: "中小企業" }]);
    updateBlock(c2, "VALUE_PROPOSITION", "ADD", [{ id: "vp-1", text: "VP", link_to_block_id: "cs-1" }]);
    expectToolError(4001, () => updateBlock(c2, "REVENUE_STREAMS", "ADD", [{ text: "訂閱費" }]));
    expect(c2.blocks.REVENUE_STREAMS).toEqual([]);
  });

  it("rule 2: REVENUE_STREAMS passes once VP and CH support are present", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CUSTOMER_SEGMENTS", "ADD", [{ id: "cs-1", text: "中小企業" }]);
    updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ id: "vp-1", text: "VP", link_to_block_id: "cs-1" }]);
    updateBlock(canvas, "CHANNELS", "ADD", [{ id: "ch-1", text: "官網" }]);
    const result = updateBlock(canvas, "REVENUE_STREAMS", "ADD", [{ id: "rs-1", text: "訂閱費" }]);
    expect(result).toHaveLength(1);
    expect(canvas.blocks.REVENUE_STREAMS[0].id).toBe("rs-1");
  });

  it("rule 3: ADD KEY_ACTIVITIES / KEY_RESOURCES items without a matching COST_STRUCTURE factor throws 4001 (canvas unchanged)", () => {
    const { canvas } = newCanvas();
    let before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () => updateBlock(canvas, "KEY_ACTIVITIES", "ADD", [{ text: "行銷活動" }]));
    expect(canvas).toEqual(before);
    before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () => updateBlock(canvas, "KEY_RESOURCES", "ADD", [{ text: "工程師" }]));
    expect(canvas).toEqual(before);
  });

  it("rule 3: KA/KR pass when a cost factor matches by id link in either direction", () => {
    const { canvas } = newCanvas();
    // direction A: KA item links to an existing cost item
    updateBlock(canvas, "COST_STRUCTURE", "ADD", [{ id: "cost-1", text: "開發成本" }]);
    expect(() =>
      updateBlock(canvas, "KEY_ACTIVITIES", "ADD", [{ id: "ka-1", text: "工程", link_to_block_id: "cost-1" }])
    ).not.toThrow();
    // direction B: cost item links to a (later-added) KA item id
    updateBlock(canvas, "COST_STRUCTURE", "ADD", [{ id: "cost-2", text: "行銷成本", link_to_block_id: "kr-1" }]);
    expect(() =>
      updateBlock(canvas, "KEY_RESOURCES", "ADD", [{ id: "kr-1", text: "品牌" }])
    ).not.toThrow();
    expect(canvas.blocks.KEY_ACTIVITIES).toHaveLength(1);
    expect(canvas.blocks.KEY_RESOURCES).toHaveLength(1);
  });

  it("rollback: REMOVE of a CS item that a VP explicitly links to throws 4001 and restores the block", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CUSTOMER_SEGMENTS", "ADD", [{ id: "cs-1", text: "中小企業" }]);
    updateBlock(canvas, "VALUE_PROPOSITION", "ADD", [{ id: "vp-1", text: "VP", link_to_block_id: "cs-1" }]);
    const before = JSON.parse(JSON.stringify(canvas));
    expectToolError(4001, () => updateBlock(canvas, "CUSTOMER_SEGMENTS", "REMOVE", [{ id: "cs-1", text: "" }]));
    expect(canvas).toEqual(before);
  });
});

// ---------------------------------------------------------------------------
// MCP-level round trips through the registered server (InMemoryTransport)
// ---------------------------------------------------------------------------

describe("MCP round trips", () => {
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

  it("lists bm_canvas_create and bm_canvas_update_block", async () => {
    const { server, client } = await connectTestClient();
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toContain("bm_canvas_create");
    expect(names).toContain("bm_canvas_update_block");
    await client.close();
    await server.close();
  });

  it("bm_canvas_create returns { session_handle, canvas_id, status: CREATED, message } and stores the session", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "循環econ", industry: "共享經濟", initial_value_proposition: "閒置資源變現" }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("CREATED");
    expect(typeof sc.message).toBe("string");
    expect(sc.session_handle).toMatch(/^bmsess_[0-9a-f-]{36}$/);
    expect(sc.canvas_id).toMatch(UUID_RE);
    const session = getSession(sc.session_handle as string);
    expect(session).not.toBeNull();
    expect(session!.canvas).not.toBeNull();
    expect(session!.canvas!.blocks.VALUE_PROPOSITION).toHaveLength(1);
    await client.close();
    await server.close();
  });

  it("bm_canvas_update_block ADD round trip mutates the stored canvas", async () => {
    const { server, client } = await connectTestClient();
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "T", industry: "I" }
    });
    const handle = (created.structuredContent as Record<string, unknown>).session_handle as string;
    const updated = await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }, { text: "經銷商" }]
      }
    });
    const sc = updated.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("UPDATED");
    expect(sc.block_name).toBe("CHANNELS");
    expect(sc.action).toBe("ADD");
    const items = sc.items as Array<Record<string, unknown>>;
    expect(items).toHaveLength(2);
    expect(items[0].id).toMatch(UUID_RE);
    const session = getSession(handle)!;
    expect(session.canvas!.blocks.CHANNELS).toHaveLength(2);
    await client.close();
    await server.close();
  });

  it("unknown session handle surfaces JSON-RPC error 4003 Session_Not_Found (v1.6.1 split)", async () => {
    const { server, client } = await connectTestClient();
    const err = await client
      .callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: "bmsess_00000000-0000-4000-8000-000000000000",
          block_name: "CHANNELS",
          action: "ADD",
          items: [{ text: "官網" }]
        }
      })
      .then(
        () => null,
        (e: unknown) => e
      );
    expect(err).toMatchObject({ code: 4003 });
    expect((err as Error).message).toContain("Session_Not_Found");
    await client.close();
    await server.close();
  });

  it("session without a canvas surfaces 4003 Session_No_Canvas (v1.6.1 split)", async () => {
    const { server, client } = await connectTestClient();
    // A live session created directly in the store: exists, not expired,
    // canvas === null (bm_canvas_create was never called for it).
    const handle = createSession();
    const err = await client
      .callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: handle,
          block_name: "CHANNELS",
          action: "ADD",
          items: [{ text: "官網" }]
        }
      })
      .then(
        () => null,
        (e: unknown) => e
      );
    expect(err).toMatchObject({ code: 4003 });
    expect((err as Error).message).toContain("Session_No_Canvas");
    await client.close();
    await server.close();
  });

  it("expired session (> 24h TTL) surfaces JSON-RPC error 4003", async () => {
    const { server, client } = await connectTestClient();
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "T", industry: "I" }
    });
    const handle = (created.structuredContent as Record<string, unknown>).session_handle as string;
    const session = getSession(handle)!;
    session.createdAt = Date.now() - 25 * 60 * 60 * 1000; // push past the 24h TTL
    const err = await client
      .callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: handle,
          block_name: "CHANNELS",
          action: "ADD",
          items: [{ text: "官網" }]
        }
      })
      .then(
        () => null,
        (e: unknown) => e
      );
    expect(err).toMatchObject({ code: 4003 });
    expect((err as Error).message).toContain("Session_Expired");
    await client.close();
    await server.close();
  });

  it("invalid params surface JSON-RPC error -32602", async () => {
    const { server, client } = await connectTestClient();
    // missing required title/industry
    await expect(
      client.callTool({ name: "bm_canvas_create", arguments: {} })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    // invalid block_name enum value
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "T", industry: "I" }
    });
    const handle = (created.structuredContent as Record<string, unknown>).session_handle as string;
    await expect(
      client.callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: handle,
          block_name: "not_a_block",
          action: "ADD",
          items: [{ text: "x" }]
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("audit violation through the tool surfaces JSON-RPC error 4001 and the stored canvas is unchanged", async () => {
    const { server, client } = await connectTestClient();
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "T", industry: "I" }
    });
    const handle = (created.structuredContent as Record<string, unknown>).session_handle as string;
    const before = JSON.parse(JSON.stringify(getSession(handle)!.canvas));
    await expect(
      client.callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: handle,
          block_name: "VALUE_PROPOSITION",
          action: "ADD",
          items: [{ text: "沒有客群的價值主張" }]
        }
      })
    ).rejects.toMatchObject({ code: 4001 });
    expect(getSession(handle)!.canvas).toEqual(before);
    await client.close();
    await server.close();
  });

  it("plain registerTool() after the override is installed: discoverable in tools/list but uncallable (-32601) — Tasks 4–9 must use registerToolWithJsonRpcErrors()", async () => {
    const { server, client } = await connectTestClient();
    // createServer() → registerCanvasTools() already installed the tools/call
    // override. Register a probe tool via the plain SDK path.
    server.registerTool(
      "bm_plain_probe",
      { description: "plain-registered probe", inputSchema: z.object({}) },
      async () => ({ content: [{ type: "text" as const, text: "ok" }] })
    );
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain("bm_plain_probe");
    // The override consults ONLY its WeakMap registry, so the plain-registered
    // tool is entirely uncallable through it — pins the documented consequence.
    await expect(
      client.callTool({ name: "bm_plain_probe", arguments: {} })
    ).rejects.toMatchObject({ code: ErrorCode.MethodNotFound }); // -32601
    await client.close();
    await server.close();
  });

  // v1.8 O1（bm-req-tool-canvas-create 修訂）：seeded create 於 response 附 notes
  it("v1.8 O1: seeded create surfaces the strict-Rule-1 trap via notes", async () => {
    const { server, client } = await connectTestClient();
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "T", industry: "I", initial_value_proposition: "seed VP" }
    });
    const sc = created.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("CREATED");
    expect(Array.isArray(sc.notes)).toBe(true);
    const notes = (sc.notes as string[]).join(" ");
    expect(notes).toContain("link_to_block_id");
    expect(notes).toContain("4001");
    expect(notes).toContain("Canvas_Logic_Conflict");
    // Trap 為真：未處理 seed 前任何後續mutation → 4001。
    const handle = sc.session_handle as string;
    await expect(
      client.callTool({
        name: "bm_canvas_update_block",
        arguments: {
          session_handle: handle,
          block_name: "CHANNELS",
          action: "ADD",
          items: [{ text: "x" }]
        }
      })
    ).rejects.toMatchObject({ code: 4001 });
    await client.close();
    await server.close();
  });

  it("v1.8 O1: unseeded create has no notes field（Strict 形狀不變）", async () => {
    const { server, client } = await connectTestClient();
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "T", industry: "I" }
    });
    const sc = created.structuredContent as Record<string, unknown>;
    expect("notes" in sc).toBe(false);
    await client.close();
    await server.close();
  });
});
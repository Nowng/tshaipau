/**
 * batch_update.test.ts — v1.1 Task 1: batch write-back for
 * bm_canvas_update_block (`diffs` param) + engine `applyBatchDiff`.
 *
 * Pinned behaviours:
 *   - applyBatchDiff applies 1–5 diffs atomically; on ANY failure (incl.
 *     integrity-audit 4001 or REMOVE of a nonexistent id) the ENTIRE canvas
 *     is restored to the pre-batch snapshot, blocks AND updated_at.
 *   - Schema: `diffs` must hold 1–5 canvasDiffSchema entries; empty or >5 →
 *     parse failure (→ JSON-RPC -32602 path).
 *   - Handler: `diffs` and the legacy block_name/action/items triple are
 *     mutually exclusive; both given or neither given → -32602 (enforced at
 *     schema parse, per implementation decision recorded in the task report).
 *   - Legacy single-block path keeps working unchanged (regression).
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { applyBatchDiff, createCanvas, updateBlock } from "../src/engine/canvas_manager.js";
import { ToolError } from "../src/engine/errors.js";
import { createSession, getSession } from "../src/engine/session.js";
import { canvasDiffSchema, updateBlockInput } from "../src/schema/bm_schemas.js";
import { createServer } from "../src/server.js";

/** Fresh session + empty canvas via the engine (real in-memory store, no mocks). */
function newCanvas() {
  const handle = createSession();
  const session = getSession(handle);
  if (!session) throw new Error("session not created");
  const canvas = createCanvas(session, { title: "批次測試", industry: "SaaS" });
  session.canvas = canvas;
  return { handle, session, canvas };
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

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

// ---------------------------------------------------------------------------
// Engine: applyBatchDiff — success path
// ---------------------------------------------------------------------------

describe("applyBatchDiff (engine)", () => {
  it("applies three ADDs across different blocks in one call and returns the full blocks record", () => {
    const { canvas } = newCanvas();
    const result = applyBatchDiff(canvas, [
      { block_name: "CHANNELS", action: "ADD", items: [{ text: "官網" }] },
      { block_name: "KEY_PARTNERS", action: "ADD", items: [{ text: "物流商" }, { text: "金流商" }] },
      { block_name: "CUSTOMER_RELATIONSHIPS", action: "ADD", items: [{ text: "自助服務" }] }
    ]);
    // Returns the complete post-batch blocks record (all 9 keys).
    expect(Object.keys(result).sort()).toEqual(Object.keys(canvas.blocks).sort());
    expect(result.CHANNELS).toHaveLength(1);
    expect(result.KEY_PARTNERS).toHaveLength(2);
    expect(result.CUSTOMER_RELATIONSHIPS).toHaveLength(1);
    // The canvas itself is mutated in place with the same contents.
    expect(canvas.blocks).toEqual(result);
    for (const key of ["CHANNELS", "KEY_PARTNERS", "CUSTOMER_RELATIONSHIPS"] as const) {
      for (const item of canvas.blocks[key]) {
        expect(item.id).toMatch(/^[0-9a-f-]{36}$/i);
      }
    }
  });

  it("applies REPLACE_ALL and REMOVE diffs in sequence within one batch", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CHANNELS", "ADD", [{ id: "c1", text: "官網" }, { id: "c2", text: "經銷商" }]);
    // Seed a fixed pre-batch timestamp so the bump assertion is deterministic.
    const before = "2020-01-01T00:00:00.000Z";
    canvas.metadata.updated_at = before;
    const result = applyBatchDiff(canvas, [
      { block_name: "CHANNELS", action: "REMOVE", items: [{ id: "c1", text: "" }] },
      { block_name: "KEY_PARTNERS", action: "REPLACE_ALL", items: [{ text: "新夥伴" }] }
    ]);
    expect(result.CHANNELS.map((i) => i.id)).toEqual(["c2"]);
    expect(result.KEY_PARTNERS).toHaveLength(1);
    // A successful batch must bump updated_at (was a vacuous string >= check).
    expect(canvas.metadata.updated_at).not.toEqual(before);
  });
});

// ---------------------------------------------------------------------------
// Engine: applyBatchDiff — atomic rollback
// ---------------------------------------------------------------------------

describe("applyBatchDiff atomic rollback (engine)", () => {
  it("rolls back the ENTIRE canvas (blocks + updated_at) when a later diff REMOVEs a nonexistent id", () => {
    const { canvas } = newCanvas();
    updateBlock(canvas, "CHANNELS", "ADD", [{ id: "c1", text: "官網" }]);
    // Pin a distinctive pre-batch timestamp so rollback of updated_at is observable.
    canvas.metadata.updated_at = "2020-01-01T00:00:00.000Z";
    const blocksBefore = deepClone(canvas.blocks);

    let caught: unknown;
    try {
      applyBatchDiff(canvas, [
        { block_name: "KEY_PARTNERS", action: "ADD", items: [{ text: "物流商" }] },
        { block_name: "CHANNELS", action: "REMOVE", items: [{ id: "does-not-exist", text: "" }] }
      ]);
    } catch (e) {
      caught = e;
    }
    expect(caught, "expected ToolError 4001").toBeInstanceOf(ToolError);
    expect((caught as ToolError).code).toBe(4001);
    // Every block restored to its pre-batch state (the earlier successful
    // KEY_PARTNERS ADD must be gone too).
    expect(canvas.blocks).toEqual(blocksBefore);
    expect(canvas.metadata.updated_at).toBe("2020-01-01T00:00:00.000Z");
  });

  it("rolls back the ENTIRE canvas when an integrity rule (4001) fires mid-batch", () => {
    const { canvas } = newCanvas();
    canvas.metadata.updated_at = "2020-01-01T00:00:00.000Z";
    const blocksBefore = deepClone(canvas.blocks);

    // Diff 1 succeeds (CHANNELS carries no audit rule); diff 2 adds an
    // unlinked VALUE_PROPOSITION → Rule 1 violation → 4001.
    let caught: unknown;
    try {
      applyBatchDiff(canvas, [
        { block_name: "CHANNELS", action: "ADD", items: [{ text: "官網" }] },
        { block_name: "VALUE_PROPOSITION", action: "ADD", items: [{ text: "沒有客群的價值主張" }] }
      ]);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ToolError);
    expect((caught as ToolError).code).toBe(4001);
    expect(canvas.blocks).toEqual(blocksBefore);
    expect(canvas.blocks.CHANNELS).toEqual([]);
    expect(canvas.metadata.updated_at).toBe("2020-01-01T00:00:00.000Z");
  });
});

// ---------------------------------------------------------------------------
// Schema: canvasDiffSchema + updateBlockInput diffs mode
// ---------------------------------------------------------------------------

describe("batch diff schemas", () => {
  const diff = { block_name: "CHANNELS", action: "ADD", items: [{ text: "官網" }] };

  it("canvasDiffSchema accepts a well-formed diff and rejects malformed ones", () => {
    expect(canvasDiffSchema.parse(diff)).toMatchObject(diff);
    expect(() => canvasDiffSchema.parse({ ...diff, block_name: "cs" })).toThrow();
    expect(() => canvasDiffSchema.parse({ ...diff, action: "MERGE" })).toThrow();
    expect(() => canvasDiffSchema.parse({ block_name: "CHANNELS", action: "ADD" })).toThrow();
    expect(() => canvasDiffSchema.parse({ action: "ADD", items: [] })).toThrow();
  });

  it("updateBlockInput accepts 1–5 diffs without the legacy triple", () => {
    const one = { session_handle: "bmsess_x", diffs: [diff] };
    expect(updateBlockInput.parse(one)).toMatchObject(one);
    const five = {
      session_handle: "bmsess_x",
      diffs: Array.from({ length: 5 }, () => diff)
    };
    expect(updateBlockInput.parse(five).diffs).toHaveLength(5);
  });

  it("updateBlockInput rejects an empty diffs array and more than 5 diffs", () => {
    expect(() => updateBlockInput.parse({ session_handle: "bmsess_x", diffs: [] })).toThrow();
    expect(() =>
      updateBlockInput.parse({
        session_handle: "bmsess_x",
        diffs: Array.from({ length: 6 }, () => diff)
      })
    ).toThrow();
  });

  it("updateBlockInput rejects diffs together with the legacy triple, and neither mode", () => {
    expect(() =>
      updateBlockInput.parse({
        session_handle: "bmsess_x",
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }],
        diffs: [diff]
      })
    ).toThrow();
    expect(() => updateBlockInput.parse({ session_handle: "bmsess_x" })).toThrow();
    // Partial legacy triple is also invalid.
    expect(() => updateBlockInput.parse({ session_handle: "bmsess_x", block_name: "CHANNELS" })).toThrow();
  });

  it("legacy single-block payload still parses unchanged", () => {
    const legacy = {
      session_handle: "bmsess_x",
      block_name: "CUSTOMER_SEGMENTS",
      action: "ADD",
      items: [{ text: "x" }]
    };
    expect(updateBlockInput.parse(legacy)).toMatchObject(legacy);
  });
});

// ---------------------------------------------------------------------------
// Handler level (MCP round trips through the registered server)
// ---------------------------------------------------------------------------

describe("bm_canvas_update_block batch mode (handler)", () => {
  it("applies a diffs batch in one call and returns the full blocks record", async () => {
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
        diffs: [
          { block_name: "CHANNELS", action: "ADD", items: [{ text: "官網" }] },
          { block_name: "KEY_PARTNERS", action: "ADD", items: [{ text: "物流商" }] }
        ]
      }
    });
    const sc = updated.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("UPDATED");
    expect(sc.canvas_id).toBe((created.structuredContent as Record<string, unknown>).canvas_id);
    const blocks = sc.blocks as Record<string, Array<{ text: string }>>;
    expect(blocks.CHANNELS.map((i) => i.text)).toEqual(["官網"]);
    expect(blocks.KEY_PARTNERS.map((i) => i.text)).toEqual(["物流商"]);
    // Stored session canvas reflects the batch.
    const session = getSession(handle);
    expect(session!.canvas!.blocks.CHANNELS).toHaveLength(1);
    await client.close();
    await server.close();
  });

  it("surfaces 4001 as a JSON-RPC error and leaves the stored canvas untouched (atomic)", async () => {
    const { server, client } = await connectTestClient();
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
          diffs: [
            { block_name: "CHANNELS", action: "ADD", items: [{ text: "官網" }] },
            { block_name: "VALUE_PROPOSITION", action: "ADD", items: [{ text: "沒有客群的價值主張" }] }
          ]
        }
      })
    ).rejects.toMatchObject({ code: 4001 });
    const session = getSession(handle);
    expect(session!.canvas!.blocks.CHANNELS).toEqual([]);
    expect(session!.canvas!.blocks.VALUE_PROPOSITION).toEqual([]);
    await client.close();
    await server.close();
  });

  it("rejects diffs together with the legacy triple via JSON-RPC -32602 (schema-level enforcement)", async () => {
    const { server, client } = await connectTestClient();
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
          block_name: "CHANNELS",
          action: "ADD",
          items: [{ text: "官網" }],
          diffs: [{ block_name: "KEY_PARTNERS", action: "ADD", items: [{ text: "物流商" }] }]
        }
      })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    // Neither mode given → same -32602 path.
    await expect(
      client.callTool({ name: "bm_canvas_update_block", arguments: { session_handle: handle } })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("legacy single-block path still works unchanged (regression)", async () => {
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
        items: [{ text: "官網" }]
      }
    });
    const sc = updated.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("UPDATED");
    expect(sc.block_name).toBe("CHANNELS");
    expect(sc.action).toBe("ADD");
    expect(sc.items).toHaveLength(1);
    await client.close();
    await server.close();
  });
});

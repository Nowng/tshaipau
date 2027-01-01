/**
 * tests/snapshot.test.ts — v1.2 Task 2: named canvas snapshots + rollback
 * (bm_canvas_snapshot / bm_canvas_rollback) and the bm_simulation_run
 * session cache (optional session_handle → last_simulation_params/result).
 *
 * Drives the registered server through an in-process MCP client (same
 * pattern as tests/canvas.test.ts) and inspects the real in-memory session
 * store via getSession().
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createSession, getSession, listSnapshots } from "../src/engine/session.js";
import { createServer } from "../src/server.js";

const BOGUS_HANDLE = "bmsess_00000000-0000-4000-8000-000000000000";
const SNAP_ID_RE = /^snap_[0-9a-f]{8}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const BASE_SIM = {
  cac: 100,
  arpu: 50,
  monthly_churn_rate: 0.05,
  fixed_opex_monthly: 1_000,
  starting_cash: 100_000
};

async function connectTestClient() {
  const server = createServer();
  const client = new Client({ name: "snapshot-client", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  await client.request(
    {
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "snapshot-client", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { server, client };
}

/** Fresh canvas via the tool surface; returns the session handle. */
async function newCanvasHandle(client: Client): Promise<string> {
  const created = await client.callTool({
    name: "bm_canvas_create",
    arguments: { title: "快照測試", industry: "SaaS" }
  });
  return (created.structuredContent as Record<string, unknown>).session_handle as string;
}

function structured(result: { structuredContent?: unknown }): Record<string, unknown> {
  return result.structuredContent as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// bm_canvas_snapshot
// ---------------------------------------------------------------------------

describe("bm_canvas_snapshot", () => {
  it("returns { snapshot_id, snapshot_label, created_at, block_item_counts, status } with snap_<8 hex> id", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    const result = await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    const sc = structured(result);
    expect(sc.status).toBe("SNAPSHOT_CREATED");
    expect(sc.snapshot_label).toBe("v1");
    expect(sc.snapshot_id).toMatch(SNAP_ID_RE);
    expect(new Date(sc.created_at as string).toISOString()).toBe(sc.created_at);
    const counts = sc.block_item_counts as Record<string, number>;
    expect(counts.CHANNELS).toBe(1);
    expect(counts.VALUE_PROPOSITION).toBe(0);
    // Stored in the session under the label, with the deep-copied blocks.
    const session = getSession(handle)!;
    const snap = session.snapshots!["v1"];
    expect(snap.snapshot_id).toBe(sc.snapshot_id);
    expect(snap.label).toBe("v1");
    expect(snap.blocks.CHANNELS).toHaveLength(1);
    await client.close();
    await server.close();
  });

  it("deep-copies the canvas: later mutations do not alias the snapshot", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    // Mutate the live canvas after the snapshot.
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "經銷商" }]
      }
    });
    const session = getSession(handle)!;
    expect(session.canvas!.blocks.CHANNELS).toHaveLength(2);
    // The snapshot must still hold only the original single item.
    const snap = session.snapshots!["v1"];
    expect(snap.blocks.CHANNELS).toHaveLength(1);
    expect(snap.blocks.CHANNELS[0].text).toBe("官網");
    // Item objects must not be shared references either.
    expect(snap.blocks.CHANNELS[0]).not.toBe(session.canvas!.blocks.CHANNELS[0]);
    await client.close();
    await server.close();
  });

  it("stores the optional description alongside the snapshot", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "草案", description: "初始空白板" }
    });
    const snap = getSession(handle)!.snapshots!["草案"];
    expect(snap.description).toBe("初始空白板");
    await client.close();
    await server.close();
  });

  it("overwrites when the same label is snapshotted again (latest content wins)", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    const second = await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    const session = getSession(handle)!;
    expect(Object.keys(session.snapshots!)).toEqual(["v1"]);
    expect(session.snapshots!["v1"].blocks.CHANNELS).toHaveLength(1);
    expect(session.snapshots!["v1"].snapshot_id).toMatch(SNAP_ID_RE);
    expect(structured(second).snapshot_id).toBe(session.snapshots!["v1"].snapshot_id);
    await client.close();
    await server.close();
  });

  it("unknown session handle surfaces JSON-RPC error 4003", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({
        name: "bm_canvas_snapshot",
        arguments: { session_handle: BOGUS_HANDLE, snapshot_label: "v1" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("session without a canvas surfaces JSON-RPC error 4003", async () => {
    const { server, client } = await connectTestClient();
    const handle = createSession(); // canvasless session, straight from the store
    await expect(
      client.callTool({
        name: "bm_canvas_snapshot",
        arguments: { session_handle: handle, snapshot_label: "v1" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("expired session handle surfaces JSON-RPC error 4003", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    // Same TTL rewind pattern as the simulation-cache expiry test below.
    getSession(handle)!.createdAt -= DAY_MS + 1000;
    await expect(
      client.callTool({
        name: "bm_canvas_snapshot",
        arguments: { session_handle: handle, snapshot_label: "v1" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// bm_canvas_rollback
// ---------------------------------------------------------------------------

describe("bm_canvas_rollback", () => {
  it("restores blocks from the snapshot and reports { session_handle, restored_snapshot_label, restored_at, status }", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    // Drift the canvas away from the snapshot.
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "REPLACE_ALL",
        items: [{ text: "完全不同的內容" }]
      }
    });
    const result = await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    const sc = structured(result);
    expect(sc.status).toBe("CANVAS_RESTORED");
    expect(sc.session_handle).toBe(handle);
    expect(sc.restored_snapshot_label).toBe("v1");
    expect(new Date(sc.restored_at as string).toISOString()).toBe(sc.restored_at);
    const session = getSession(handle)!;
    expect(session.canvas!.blocks.CHANNELS).toHaveLength(1);
    expect(session.canvas!.blocks.CHANNELS[0].text).toBe("官網");
    // metadata.updated_at was refreshed by the rollback.
    expect(session.canvas!.metadata.updated_at).toBe(sc.restored_at);
    await client.close();
    await server.close();
  });

  it("keeps the snapshot: mutate again and roll back a second time", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "第一次偏離" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    expect(getSession(handle)!.canvas!.blocks.CHANNELS).toHaveLength(0);
    // Second drift + second rollback still works (snapshot not consumed).
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "第二次偏離" }]
      }
    });
    const second = await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    expect(structured(second).status).toBe("CANVAS_RESTORED");
    expect(getSession(handle)!.canvas!.blocks.CHANNELS).toHaveLength(0);
    expect(getSession(handle)!.snapshots!["v1"]).toBeDefined();
    await client.close();
    await server.close();
  });

  it("rollback restores a copy: mutating the canvas afterwards does not corrupt the snapshot", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    // Mutate the restored canvas; the snapshot must stay pristine.
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "回滾後新增" }]
      }
    });
    const snap = getSession(handle)!.snapshots!["v1"];
    expect(snap.blocks.CHANNELS).toHaveLength(1);
    expect(snap.blocks.CHANNELS[0].text).toBe("官網");
    await client.close();
    await server.close();
  });

  it("unknown snapshot label surfaces JSON-RPC error 4002 Snapshot_NotFound", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await expect(
      client.callTool({
        name: "bm_canvas_rollback",
        arguments: { session_handle: handle, snapshot_label: "不存在" }
      })
    ).rejects.toMatchObject({ code: 4002 });
    await client.close();
    await server.close();
  });

  it("unknown session handle surfaces JSON-RPC error 4003", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({
        name: "bm_canvas_rollback",
        arguments: { session_handle: BOGUS_HANDLE, snapshot_label: "v1" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("expired session handle surfaces JSON-RPC error 4003 even with a stored snapshot", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    getSession(handle)!.createdAt -= DAY_MS + 1000;
    await expect(
      client.callTool({
        name: "bm_canvas_rollback",
        arguments: { session_handle: handle, snapshot_label: "v1" }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("rejects prototype-chain labels (toString/constructor/__proto__) with 4002 and leaves the canvas intact", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "v1" }
    });
    // Drift the canvas so a bogus "restore" would be observable.
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "REPLACE_ALL",
        items: [{ text: "偏離內容" }]
      }
    });
    // These labels resolve to inherited Object.prototype members, never to a
    // real snapshot — every one must be rejected with 4002, not "restored".
    for (const label of ["toString", "constructor", "__proto__"]) {
      await expect(
        client.callTool({
          name: "bm_canvas_rollback",
          arguments: { session_handle: handle, snapshot_label: label }
        })
      ).rejects.toMatchObject({ code: 4002 });
    }
    const session = getSession(handle)!;
    // No structuredClone(undefined) corruption: the drifted canvas stands.
    expect(session.canvas!.blocks.CHANNELS).toHaveLength(1);
    expect(session.canvas!.blocks.CHANNELS[0].text).toBe("偏離內容");
    // The real snapshot is untouched and still the only stored one.
    expect(listSnapshots(session).map((s) => s.label)).toEqual(["v1"]);
    await client.close();
    await server.close();
  });

  it("stores a '__proto__' label as an own key and round-trips through rollback", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "ADD",
        items: [{ text: "官網" }]
      }
    });
    const created = await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "__proto__" }
    });
    expect(structured(created).status).toBe("SNAPSHOT_CREATED");
    const session = getSession(handle)!;
    // The snapshot must be an OWN key of the map — a plain assignment would
    // hit Object.prototype's __proto__ setter and pollute the prototype.
    expect(Object.hasOwn(session.snapshots!, "__proto__")).toBe(true);
    expect(Object.getPrototypeOf(session.snapshots!)).toBe(Object.prototype);
    expect(listSnapshots(session).map((s) => s.label)).toEqual(["__proto__"]);
    // Drift, then roll back from the "__proto__"-labelled snapshot.
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CHANNELS",
        action: "REPLACE_ALL",
        items: [{ text: "偏離內容" }]
      }
    });
    const result = await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "__proto__" }
    });
    expect(structured(result).status).toBe("CANVAS_RESTORED");
    expect(getSession(handle)!.canvas!.blocks.CHANNELS[0].text).toBe("官網");
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// bm_simulation_run session cache (optional session_handle)
// ---------------------------------------------------------------------------

describe("bm_simulation_run session cache", () => {
  it("with session_handle: caches last_simulation_params/last_simulation_result and touches the session", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    // Wind the session back (still within the TTL — an expired handle must
    // surface 4003, see the next-but-one test) so the call also proves
    // touchSession refreshed the timestamp.
    const session = getSession(handle)!;
    session.createdAt -= 1000;
    const before = Date.now();
    const result = await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    expect(structured(result).status).toBe("SUCCESS");
    const cached = getSession(handle)!;
    expect(cached.last_simulation_params).toEqual({ ...BASE_SIM, months: 36 });
    // The cache must not carry the transport field.
    expect(cached.last_simulation_params).not.toHaveProperty("session_handle");
    expect(cached.last_simulation_result).not.toBeNull();
    expect(cached.last_simulation_result!.monthly).toHaveLength(36);
    expect(cached.last_simulation_result!.unit_economics).toBeDefined();
    // Session was refreshed (no longer expired) by the cached run.
    expect(cached.createdAt).toBeGreaterThanOrEqual(before);
    await client.close();
    await server.close();
  });

  it("without session_handle: fully stateless — no session is touched", async () => {
    const { server, client } = await connectTestClient();
    const h1 = await newCanvasHandle(client);
    const h2 = await newCanvasHandle(client);
    const result = await client.callTool({ name: "bm_simulation_run", arguments: { ...BASE_SIM } });
    expect(structured(result).status).toBe("SUCCESS");
    for (const h of [h1, h2]) {
      const s = getSession(h)!;
      expect(s.last_simulation_params).toBeUndefined();
      expect(s.last_simulation_result).toBeUndefined();
    }
    await client.close();
    await server.close();
  });

  it("unknown session_handle surfaces JSON-RPC error 4003", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({
        name: "bm_simulation_run",
        arguments: { ...BASE_SIM, session_handle: BOGUS_HANDLE }
      })
    ).rejects.toMatchObject({ code: 4003 });
    await client.close();
    await server.close();
  });

  it("expired session_handle surfaces JSON-RPC error 4003 and writes no cache", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    getSession(handle)!.createdAt -= DAY_MS + 1000;
    await expect(
      client.callTool({
        name: "bm_simulation_run",
        arguments: { ...BASE_SIM, session_handle: handle }
      })
    ).rejects.toMatchObject({ code: 4003 });
    const cached = getSession(handle)!;
    expect(cached.last_simulation_params).toBeUndefined();
    expect(cached.last_simulation_result).toBeUndefined();
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// v2.1 R2 — rollback invalidates the simulation cache
// (bm-req-rollback-cache-invalidation): rolling back to a snapshot rewinds
// the canvas, so the cached financial baseline no longer describes the
// current canvas — bm_pitch_deck_generate must degrade to the percent-only
// template instead of serving stale numbers.
// ---------------------------------------------------------------------------

describe("v2.1 R2 — rollback invalidates simulation cache", () => {
  // Rule 1 (STRICT): VP items must explicitly link to CS items; the tool
  // schema requires item ids to be UUIDs, so fixtures use fixed UUIDs.
  const CS_ID = "00000000-0000-4000-8000-000000000001";
  const VP1_ID = "00000000-0000-4000-8000-000000000002";
  const VP2_ID = "00000000-0000-4000-8000-000000000003";
  it("pitch deck after rollback degrades to the percent-only template with hint (no stale cached numbers)", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    // 1) Run a simulation so the session cache holds a complete baseline.
    //    Rule 1 (STRICT): every VP must explicitly link to a CS item —
    //    seed CS first, then a linked VP.
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CUSTOMER_SEGMENTS",
        action: "ADD",
        items: [{ id: CS_ID, text: "中小企業" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "VALUE_PROPOSITION",
        action: "ADD",
        items: [{ id: VP1_ID, text: "十分鐘完成健康檢查", link_to_block_id: CS_ID }]
      }
    });
    const sim = await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    expect(structured(sim).status).toBe("SUCCESS");
    // Sanity: while the cache is alive the deck is quantitative.
    const deckBefore = await client.callTool({
      name: "bm_pitch_deck_generate",
      arguments: { session_handle: handle, target_audience: "VC_SEED" }
    });
    const slide4Before = (structured(deckBefore).slides as Array<Record<string, unknown>>)
      .find((s) => s.slide_number === 4)!;
    expect(slide4Before.financial_evidence).toBeDefined();

    // 2) Snapshot, then materially change the value proposition (add a
    //    second linked VP — rollback must restore the pre-change canvas).
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "pre-change" }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "VALUE_PROPOSITION",
        action: "ADD",
        items: [{ id: VP2_ID, text: "完全不同的價值主張", link_to_block_id: CS_ID }]
      }
    });
    // 3) Roll back — the cache must not survive the rewind.
    const rb = await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "pre-change" }
    });
    expect(structured(rb).status).toBe("CANVAS_RESTORED");
    const session = getSession(handle)!;
    expect(session.last_simulation_params).toBeUndefined();
    expect(session.last_simulation_result).toBeUndefined();

    // 4) The deck now degrades: percent-only template + hint to run simulation.
    const deckAfter = await client.callTool({
      name: "bm_pitch_deck_generate",
      arguments: { session_handle: handle, target_audience: "VC_SEED" }
    });
    const slides = structured(deckAfter).slides as Array<Record<string, unknown>>;
    const slide4 = slides.find((s) => s.slide_number === 4)!;
    expect(slide4.financial_evidence).toBeUndefined();
    const bullets = slide4.key_bullets as string[];
    expect(bullets.some((b) => b.includes("商業模式財務數據待補"))).toBe(true);
    expect(bullets.some((b) => b.includes("建議先呼叫 bm_simulation_run"))).toBe(true);
    await client.close();
    await server.close();
  });

  it("rollback on a cache-less session: unchanged, no throw, cache stays empty", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "empty" }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CUSTOMER_RELATIONSHIPS",
        action: "ADD",
        items: [{ text: "自動化" }]
      }
    });
    const rb = await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "empty" }
    });
    expect(structured(rb).status).toBe("CANVAS_RESTORED");
    const session = getSession(handle)!;
    expect(session.last_simulation_params).toBeUndefined();
    expect(session.last_simulation_result).toBeUndefined();
    await client.close();
    await server.close();
  });

  it("re-running the simulation after rollback restores a quantitative deck (cache consistency)", async () => {
    const { server, client } = await connectTestClient();
    const handle = await newCanvasHandle(client);
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "CUSTOMER_SEGMENTS",
        action: "ADD",
        items: [{ id: CS_ID, text: "中小企業" }]
      }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "VALUE_PROPOSITION",
        action: "ADD",
        items: [{ id: VP1_ID, text: "健康檢查", link_to_block_id: CS_ID }]
      }
    });
    await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    await client.callTool({
      name: "bm_canvas_snapshot",
      arguments: { session_handle: handle, snapshot_label: "pre-change" }
    });
    await client.callTool({
      name: "bm_canvas_update_block",
      arguments: {
        session_handle: handle,
        block_name: "VALUE_PROPOSITION",
        action: "ADD",
        items: [{ id: VP2_ID, text: "重大變更", link_to_block_id: CS_ID }]
      }
    });
    await client.callTool({
      name: "bm_canvas_rollback",
      arguments: { session_handle: handle, snapshot_label: "pre-change" }
    });
    // Fresh simulation after the rewind — the deck must be quantitative again.
    await client.callTool({
      name: "bm_simulation_run",
      arguments: { ...BASE_SIM, session_handle: handle }
    });
    const deck = await client.callTool({
      name: "bm_pitch_deck_generate",
      arguments: { session_handle: handle, target_audience: "VC_SEED" }
    });
    const slides = structured(deck).slides as Array<Record<string, unknown>>;
    const slide4 = slides.find((s) => s.slide_number === 4)!;
    expect(slide4.financial_evidence).toBeDefined();
    await client.close();
    await server.close();
  });
});
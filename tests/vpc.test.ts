/**
 * tests/vpc.test.ts — v1.8 T3+T4: VPC (Value Proposition Canvas) 主體。
 *
 * Specs: bm-req-vpc-canvas（lazy creation、三 action CRUD、批次整批回滾、
 * 僅結構驗證無跨項 strict audit、不纳入 snapshot/rollback）＋
 * bm-req-vpc-render（bm_vpc_render mirror bm_canvas_render、三欄 SVG、
 * report 純加法整合、Session_No_Vpc cause）。設計 §4.7。
 *
 * 測試模式沿 tests/canvas.test.ts：引擎層直接呼叫 pure function＋
 * MCP 層走 createServer() + InMemoryTransport（connectTestClient）。
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  applyVpcBatchDiff,
  createCanvas,
  createVpcCanvas,
  updateVpcBlock
} from "../src/engine/canvas_manager.js";
import { ToolError } from "../src/engine/errors.js";
import { generateReportHtml } from "../src/engine/report_html.js";
import { createSession, getSnapshot, getSession } from "../src/engine/session.js";
import { renderVpcSvg } from "../src/engine/vpc_svg.js";
import { BLOCK_KEYS, VPC_BLOCK_KEYS } from "../src/schema/bm_schemas.js";
import { createServer } from "../src/server.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOGUS_UUID = "00000000-0000-4000-8000-000000000000";
const BOGUS_HANDLE = "bmsess_00000000-0000-4000-8000-000000000000";

/** Fresh session — VPC 是 lazy creation，初始 session.vpc 必為 undefined。 */
function newVpcSession() {
  const handle = createSession();
  const session = getSession(handle);
  if (!session) throw new Error("session not created");
  expect(session.vpc).toBeUndefined();
  return { handle, session };
}

/** Fresh session + detached VPC canvas（模擬首次成功 update 后的 attach 狀態）。 */
function newVpc() {
  const { handle, session } = newVpcSession();
  const vpc = createVpcCanvas(session);
  session.vpc = vpc;
  return { handle, session, vpc };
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
// Engine: createVpcCanvas（lazy creation 的產物形状）
// ---------------------------------------------------------------------------

describe("createVpcCanvas", () => {
  it("returns a vpc with 7 empty blocks, uuid vpc_id, session handle and ISO updated_at", () => {
    const { handle, vpc } = newVpc();
    expect(vpc.vpc_id).toMatch(UUID_RE);
    expect(vpc.session_handle).toBe(handle);
    expect(new Date(vpc.updated_at).toISOString()).toBe(vpc.updated_at);
    expect(Object.keys(vpc.blocks).sort()).toEqual([...VPC_BLOCK_KEYS].sort());
    for (const key of VPC_BLOCK_KEYS) {
      expect(vpc.blocks[key]).toEqual([]);
    }
  });
});

// ---------------------------------------------------------------------------
// Engine: updateVpcBlock — 三 action CRUD（mirror updateBlock 契約）
// ---------------------------------------------------------------------------

describe("updateVpcBlock", () => {
  it("ADD appends items: auto uuid for id-less items, keeps provided id/tags/job_type", () => {
    const { vpc } = newVpc();
    const result = updateVpcBlock(vpc, "CUSTOMER_JOBS", "ADD", [
      { text: "快速完成報稅" },
      { id: BOGUS_UUID, text: "社交形象", tags: ["t1"], job_type: "social" }
    ]);
    expect(result).toHaveLength(2);
    expect(result[0].id).toMatch(UUID_RE);
    expect(result[0].text).toBe("快速完成報稅");
    expect(result[0].job_type).toBeUndefined();
    expect(result[1].id).toBe(BOGUS_UUID);
    expect(result[1].tags).toEqual(["t1"]);
    expect(result[1].job_type).toBe("social");
    expect(vpc.blocks.CUSTOMER_JOBS).toHaveLength(2);
  });

  it("REPLACE_ALL swaps the block content", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "PAINS", "ADD", [{ text: "舊痛點" }]);
    const result = updateVpcBlock(vpc, "PAINS", "REPLACE_ALL", [{ text: "新痛點" }]);
    expect(result).toHaveLength(1);
    expect(result[0].text).toBe("新痛點");
    expect(vpc.blocks.PAINS).toHaveLength(1);
  });

  it("REMOVE deletes by id and returns the remaining items", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "GAINS", "ADD", [
      { id: BOGUS_UUID, text: "保留項" },
      { id: "11111111-1111-4111-8111-111111111111", text: "移除項" }
    ]);
    const result = updateVpcBlock(vpc, "GAINS", "REMOVE", [
      { id: "11111111-1111-4111-8111-111111111111" }
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].text).toBe("保留項");
    expect(vpc.blocks.GAINS).toHaveLength(1);
  });

  it("REMOVE of a non-existent id throws 4001 and restores the previous state", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "PAINS", "ADD", [{ id: BOGUS_UUID, text: "痛點A" }]);
    const before = JSON.parse(JSON.stringify({ blocks: vpc.blocks, updated_at: vpc.updated_at }));
    const err = expectToolError(4001, () =>
      updateVpcBlock(vpc, "PAINS", "REMOVE", [{ id: "22222222-2222-4222-8222-222222222222" }])
    );
    expect(err.message).toContain("Canvas_Logic_Conflict");
    expect(JSON.parse(JSON.stringify({ blocks: vpc.blocks, updated_at: vpc.updated_at }))).toEqual(before);
  });

  it("job_type is optional and NOT enforced across blocks (structural validation only)", () => {
    const { vpc } = newVpc();
    // job_type 在 CUSTOMER_JOBS 以外欄位也收（v1.8 不跨欄位強制）。
    const result = updateVpcBlock(vpc, "PAIN_RELIEVERS", "ADD", [
      { text: "自動化報稅", job_type: "functional" }
    ]);
    expect(result[0].job_type).toBe("functional");
  });

  it("no strict cross-item audit: link_to_block_id to unknown/BMC-shaped ids still succeeds", () => {
    const { vpc } = newVpc();
    // reliever→pain、creator→gain、job_type 一致性皆為可选语义（設計 §5-1）。
    const result = updateVpcBlock(vpc, "PAIN_RELIEVERS", "ADD", [
      { text: "緩解方案", link_to_block_id: "some-bmc-item-id" }
    ]);
    expect(result[0].link_to_block_id).toBe("some-bmc-item-id");
    expect(vpc.blocks.PAIN_RELIEVERS).toHaveLength(1);
  });

  it("refreshes updated_at on success", () => {
    const { vpc } = newVpc();
    const before = vpc.updated_at;
    // 等 1ms 確保 ISO 毫秒層面可比較。
    const spin = Date.now();
    while (Date.now() === spin) {
      /* spin */
    }
    updateVpcBlock(vpc, "GAINS", "ADD", [{ text: "x" }]);
    expect(vpc.updated_at).not.toBe(before);
  });
});

// ---------------------------------------------------------------------------
// Engine: applyVpcBatchDiff — 逐筆套用＋整批回滾（mirror applyBatchDiff）
// ---------------------------------------------------------------------------

describe("applyVpcBatchDiff", () => {
  it("applies diffs sequentially across blocks and returns a deep copy of all blocks", () => {
    const { vpc } = newVpc();
    const blocks = applyVpcBatchDiff(vpc, [
      { block_name: "CUSTOMER_JOBS", action: "ADD", items: [{ text: "任務1" }] },
      { block_name: "PAINS", action: "ADD", items: [{ text: "痛點1" }] },
      {
        block_name: "CUSTOMER_JOBS",
        action: "ADD",
        items: [{ text: "任務2" }]
      }
    ]);
    expect(Object.keys(blocks).sort()).toEqual([...VPC_BLOCK_KEYS].sort());
    expect(blocks.CUSTOMER_JOBS).toHaveLength(2);
    expect(blocks.PAINS).toHaveLength(1);
    // defensive deep copy: 改回傳值不影響 vpc 本體。
    blocks.CUSTOMER_JOBS.push({ text: " shouldn't leak " });
    expect(vpc.blocks.CUSTOMER_JOBS).toHaveLength(2);
  });

  it("rolls back the ENTIRE batch when a later diff fails (4001)", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "GAINS", "ADD", [{ id: BOGUS_UUID, text: "原有收益" }]);
    const before = JSON.parse(JSON.stringify({ blocks: vpc.blocks, updated_at: vpc.updated_at }));
    const err = expectToolError(4001, () =>
      applyVpcBatchDiff(vpc, [
        { block_name: "CUSTOMER_JOBS", action: "ADD", items: [{ text: "批次新任務" }] },
        {
          block_name: "PAINS",
          action: "REMOVE",
          items: [{ id: "33333333-3333-4333-8333-333333333333" }]
        }
      ])
    );
    expect(err.message).toContain("Canvas_Logic_Conflict");
    // 第一筆 diff 的 ADD 也被回滾。
    expect(JSON.parse(JSON.stringify({ blocks: vpc.blocks, updated_at: vpc.updated_at }))).toEqual(before);
    expect(vpc.blocks.CUSTOMER_JOBS).toHaveLength(0);
    expect(vpc.blocks.GAINS).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Engine: renderVpcSvg — 三欄版面＋canvas_svg 契約（三色、6 項上限、escapeXml）
// ---------------------------------------------------------------------------

describe("renderVpcSvg", () => {
  it("renders all 7 block keys with the canvas color contract (empty/filled/title bar)", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "CUSTOMER_JOBS", "ADD", [{ text: "任務" }]);
    const svg = renderVpcSvg(vpc);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    for (const key of VPC_BLOCK_KEYS) {
      expect(svg).toContain(key);
    }
    expect(svg).toContain('fill="#d4edda"'); // 有內容 block
    expect(svg).toContain('fill="#eeeeee"'); // 空 block
    expect(svg).toContain('fill="#f5f5f5"'); // 標題列
  });

  it("prefixes CUSTOMER_JOBS items with 【功能】/【社交】/【情感】 when job_type is present", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "CUSTOMER_JOBS", "ADD", [
      { text: "完成報稅", job_type: "functional" },
      { text: "形象提升", job_type: "social" },
      { text: "安心感", job_type: "emotional" },
      { text: "無標記項" }
    ]);
    const svg = renderVpcSvg(vpc);
    expect(svg).toContain("【功能】完成報稅");
    expect(svg).toContain("【社交】形象提升");
    expect(svg).toContain("【情感】安心感");
    expect(svg).toContain("無標記項");
    expect(svg).not.toContain("【功能】無標記項");
  });

  it("caps each block at 6 items and shows the 「⋯ 共 N 項」 overflow marker", () => {
    const { vpc } = newVpc();
    updateVpcBlock(
      vpc,
      "PAINS",
      "ADD",
      Array.from({ length: 7 }, (_, i) => ({ text: `痛點${i + 1}` }))
    );
    const svg = renderVpcSvg(vpc);
    expect(svg).toContain("痛點6");
    expect(svg).not.toContain("痛點7");
    expect(svg).toContain("⋯ 共 7 項");
  });

  it("escapes hostile item text with the canvas_svg escapeXml contract", () => {
    const { vpc } = newVpc();
    updateVpcBlock(vpc, "PAINS", "ADD", [{ text: '<script>alert("x")</script>&\'' }]);
    const svg = renderVpcSvg(vpc);
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&quot;");
  });
});

// ---------------------------------------------------------------------------
// MCP: bm_vpc_update_block — lazy creation、cause-split、XOR、diffs
// ---------------------------------------------------------------------------

describe("bm_vpc_update_block (MCP)", () => {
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

  it("lazily creates session.vpc on the first successful update", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      expect(getSession(handle)?.vpc).toBeUndefined();
      const result = await client.callTool({
        name: "bm_vpc_update_block",
        arguments: {
          session_handle: handle,
          block_name: "CUSTOMER_JOBS",
          action: "ADD",
          items: [{ text: "快速完成報稅", job_type: "functional" }]
        }
      });
      const sc = result.structuredContent as Record<string, unknown>;
      expect(sc.status).toBe("UPDATED");
      expect(sc.session_handle).toBe(handle);
      expect(sc.vpc_id).toMatch(UUID_RE);
      expect(sc.block_name).toBe("CUSTOMER_JOBS");
      expect(sc.action).toBe("ADD");
      expect(sc.items).toHaveLength(1);
      // attach 後引擎狀態一致。
      const session = getSession(handle);
      expect(session?.vpc).toBeDefined();
      expect(session?.vpc?.vpc_id).toBe(sc.vpc_id);
      expect(session?.vpc?.blocks.CUSTOMER_JOBS).toHaveLength(1);
      expect(session?.vpc?.blocks.CUSTOMER_JOBS[0].job_type).toBe("functional");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("does NOT attach a vpc when the update fails (lazy creation only on success)", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      const err = await client
        .callTool({
          name: "bm_vpc_update_block",
          arguments: {
            session_handle: handle,
            block_name: "PAINS",
            action: "REMOVE",
            items: [{ id: BOGUS_UUID, text: "" }]
          }
        })
        .then(() => null, (e: unknown) => e);
      expect(err).toMatchObject({ code: 4001 });
      expect(getSession(handle)?.vpc).toBeUndefined();
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("works on a session without a BMC canvas (VPC session may exist alone)", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      const result = await client.callTool({
        name: "bm_vpc_update_block",
        arguments: {
          session_handle: handle,
          block_name: "GAINS",
          action: "ADD",
          items: [{ text: "純 VPC 專案" }]
        }
      });
      expect((result.structuredContent as Record<string, unknown>).status).toBe("UPDATED");
      const session = getSession(handle);
      expect(session?.canvas).toBeNull();
      expect(session?.vpc?.blocks.GAINS).toHaveLength(1);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("unknown session → 4003 Session_Not_Found", async () => {
    const { server, client } = await connectTestClient();
    try {
      const err = await client
        .callTool({
          name: "bm_vpc_update_block",
          arguments: {
            session_handle: BOGUS_HANDLE,
            block_name: "PAINS",
            action: "ADD",
            items: [{ text: "x" }]
          }
        })
        .then(() => null, (e: unknown) => e);
      expect(err).toMatchObject({ code: 4003 });
      expect((err as Error).message).toContain("Session_Not_Found");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("expired session → 4003 Session_Expired", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      const session = getSession(handle);
      if (!session) throw new Error("session not created");
      session.createdAt = Date.now() - 25 * 60 * 60 * 1000;
      const err = await client
        .callTool({
          name: "bm_vpc_update_block",
          arguments: {
            session_handle: handle,
            block_name: "PAINS",
            action: "ADD",
            items: [{ text: "x" }]
          }
        })
        .then(() => null, (e: unknown) => e);
      expect(err).toMatchObject({ code: 4003 });
      expect((err as Error).message).toContain("Session_Expired");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("rejects invalid block_name enum with -32602", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      await expect(
        client.callTool({
          name: "bm_vpc_update_block",
          arguments: {
            session_handle: handle,
            block_name: "VALUE_PROPOSITION", // BMC 欄位名不在 VPC 列舉內
            action: "ADD",
            items: [{ text: "x" }]
          }
        })
      ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("rejects diffs XOR single-item mode violation with -32602", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      await expect(
        client.callTool({
          name: "bm_vpc_update_block",
          arguments: {
            session_handle: handle,
            block_name: "PAINS",
            action: "ADD",
            items: [{ text: "x" }],
            diffs: [{ block_name: "GAINS", action: "ADD", items: [{ text: "y" }] }]
          }
        })
      ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("applies batch diffs across blocks in one call", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      const result = await client.callTool({
        name: "bm_vpc_update_block",
        arguments: {
          session_handle: handle,
          diffs: [
            { block_name: "CUSTOMER_JOBS", action: "ADD", items: [{ text: "任務1" }] },
            { block_name: "PAINS", action: "ADD", items: [{ text: "痛點1" }] }
          ]
        }
      });
      const sc = result.structuredContent as Record<string, unknown>;
      expect(sc.status).toBe("UPDATED");
      const session = getSession(handle);
      expect(session?.vpc?.blocks.CUSTOMER_JOBS).toHaveLength(1);
      expect(session?.vpc?.blocks.PAINS).toHaveLength(1);
    } finally {
      await client.close();
      await server.close();
    }
  });
});

// ---------------------------------------------------------------------------
// MCP: bm_vpc_render — Session_No_Vpc cause＋輸出形状 mirror bm_canvas_render
// ---------------------------------------------------------------------------

describe("bm_vpc_render (MCP)", () => {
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

  it("session without a VPC → 4003 with cause Session_No_Vpc", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      const err = await client
        .callTool({ name: "bm_vpc_render", arguments: { session_handle: handle } })
        .then(() => null, (e: unknown) => e);
      expect(err).toMatchObject({ code: 4003 });
      expect((err as Error).message).toContain("Session_No_Vpc");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("renders { status, svg, block_counts } mirroring bm_canvas_render", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      await client.callTool({
        name: "bm_vpc_update_block",
        arguments: {
          session_handle: handle,
          block_name: "CUSTOMER_JOBS",
          action: "ADD",
          items: [{ text: "任務1" }, { text: "任務2" }]
        }
      });
      const result = await client.callTool({
        name: "bm_vpc_render",
        arguments: { session_handle: handle }
      });
      const sc = result.structuredContent as Record<string, unknown>;
      expect(sc.status).toBe("SUCCESS");
      expect(sc.svg).toContain("<svg");
      const counts = sc.block_counts as Record<string, number>;
      expect(Object.keys(counts).sort()).toEqual([...VPC_BLOCK_KEYS].sort());
      expect(counts.CUSTOMER_JOBS).toBe(2);
      expect(counts.PAINS).toBe(0);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("touch semantics: a successful update refreshes the session activity time", async () => {
    const { server, client } = await connectTestClient();
    try {
      const handle = createSession();
      const before = getSession(handle)!.createdAt;
      await new Promise((r) => setTimeout(r, 10));
      await client.callTool({
        name: "bm_vpc_update_block",
        arguments: {
          session_handle: handle,
          block_name: "GAINS",
          action: "ADD",
          items: [{ text: "x" }]
        }
      });
      expect(getSession(handle)!.createdAt).toBeGreaterThan(before);
    } finally {
      await client.close();
      await server.close();
    }
  });
});

// ---------------------------------------------------------------------------
// Engine: report 純加法整合（bm-req-vpc-render — 無 golden、結構断言）
// ---------------------------------------------------------------------------

describe("report additive VPC integration", () => {
  /** session with BMC canvas attached（沿 report.test.ts seededSession 模式）。 */
  function sessionWithCanvas() {
    const handle = createSession();
    const session = getSession(handle);
    if (!session) throw new Error("session not created");
    const canvas = createCanvas(session, { title: "測試專案", industry: "SaaS" });
    session.canvas = canvas;
    return { handle, session };
  }

  it("with a VPC: report contains the VPC section markers and keeps the BMC section", () => {
    const { session } = sessionWithCanvas();
    const vpc = createVpcCanvas(session);
    session.vpc = vpc;
    updateVpcBlock(vpc, "CUSTOMER_JOBS", "ADD", [{ text: "任務", job_type: "functional" }]);
    const html = generateReportHtml(session);
    expect(html).toContain("價值主張圖板（VPC）");
    expect(html).toContain("PAIN_RELIEVERS");
    expect(html).toContain("九宮格總覽"); // BMC 區塊仍在（加法、非取代）
  });

  it("without a VPC: report contains NO VPC markers (pure additive, byte-stable path)", () => {
    const { session } = sessionWithCanvas();
    const html = generateReportHtml(session);
    expect(html).not.toContain("價值主張圖板");
    expect(html).not.toContain("PAIN_RELIEVERS");
    expect(html).not.toContain("CUSTOMER_JOBS");
    expect(html).not.toContain("GAIN_CREATORS");
    expect(html).toContain("九宮格總覽");
    // 結構断言：同狀態两次生成位元組一致（無 VPC 路徑不受本輪影響）。
    expect(generateReportHtml(session)).toBe(html);
  });

  it("hostile VPC item text never appears raw in the report html", () => {
    const { session } = sessionWithCanvas();
    const vpc = createVpcCanvas(session);
    session.vpc = vpc;
    updateVpcBlock(vpc, "PAINS", "ADD", [{ text: '<script>alert("x")</script>' }]);
    const html = generateReportHtml(session);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

// ---------------------------------------------------------------------------
// VPC 不纳入 snapshot/rollback 保護（設計 §5-4、文件化限制）
// ---------------------------------------------------------------------------

describe("snapshot isolation (VPC not protected)", () => {
  it("bm_canvas_snapshot captures only the 9 BMC blocks; rollback leaves the VPC untouched", async () => {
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
    try {
      const { session } = (() => {
        const handle = createSession();
        const s = getSession(handle);
        if (!s) throw new Error("session not created");
        s.canvas = createCanvas(s, { title: "測試專案", industry: "SaaS" });
        return { handle, session: s };
      })();
      const handle = session.handle;
      // 經 MCP 建立 VPC 內容。
      await client.callTool({
        name: "bm_vpc_update_block",
        arguments: {
          session_handle: handle,
          block_name: "GAINS",
          action: "ADD",
          items: [{ text: "快照前收益" }]
        }
      });
      await client.callTool({
        name: "bm_canvas_snapshot",
        arguments: { session_handle: handle, snapshot_label: "vpc-snap" }
      });
      const snapshot = getSnapshot(session, "vpc-snap");
      expect(snapshot).toBeDefined();
      // 快照僅含 9 個 BMC 欄位——VPC 不纳入（v1.8 反目標、文件化限制）。
      expect(Object.keys(snapshot!.blocks).sort()).toEqual([...BLOCK_KEYS].sort());
      // 快照后修改 VPC，rollback 不還原 VPC（無保護）。
      updateVpcBlock(session.vpc!, "GAINS", "ADD", [{ text: "快照後收益" }]);
      await client.callTool({
        name: "bm_canvas_rollback",
        arguments: { session_handle: handle, snapshot_label: "vpc-snap" }
      });
      expect(session.vpc?.blocks.GAINS).toHaveLength(2);
      expect(session.vpc?.blocks.GAINS.map((i) => i.text)).toEqual(["快照前收益", "快照後收益"]);
    } finally {
      await client.close();
      await server.close();
    }
  });
});
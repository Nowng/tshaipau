/**
 * tests/resources.test.ts — v1.2 Task 3: native MCP resources.
 *
 * Coverage:
 *  - listCanvasResources (pure): expired sessions excluded; canvas svg/json
 *    entries per live session; report URI emitted only when session.report
 *    exists (Q3 ratified: no dead URIs).
 *  - readResourceUri (pure): svg starts with `<svg`; json is JSON.parse-able
 *    and carries blocks; html carries the report content; unknown URI/handle,
 *    null canvas, and missing report all throw ResourceNotFoundError.
 *  - End-to-end over InMemoryTransport: resources/list and resources/read
 *    through createServer(), including the McpError(InvalidParams) mapping
 *    for not-found (SDK convention — no new error code).
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createCanvas } from "../src/engine/canvas_manager.js";
import { createSession, getSession, type SessionState } from "../src/engine/session.js";
import {
  listCanvasResources,
  readResourceUri,
  ResourceNotFoundError
} from "../src/handlers/resources.js";
import { createServer } from "../src/server.js";

const NOW = 1_800_000_000_000; // fixed reference clock for pure-function tests
const TTL_MS = 24 * 60 * 60 * 1000;

/** Fabricate a SessionState without touching the global store. */
function fakeSession(
  handle: string,
  opts: { createdAt?: number; withCanvas?: boolean; reportHtml?: string } = {}
): SessionState {
  const session: SessionState = {
    handle,
    createdAt: opts.createdAt ?? NOW,
    canvas: null
  };
  if (opts.withCanvas !== false) {
    // createCanvas is pure; it only reads session.handle for the linkage.
    session.canvas = createCanvas(session, { title: "測試圖板", industry: "顧問" });
  }
  if (opts.reportHtml !== undefined) {
    session.report = {
      version: 1,
      generated_at: new Date(NOW).toISOString(),
      finalized: false,
      finalized_at: null,
      html: opts.reportHtml
    };
  }
  return session;
}

const lookupOf = (sessions: SessionState[]) => (handle: string) =>
  sessions.find((s) => s.handle === handle) ?? null;

// ---------------------------------------------------------------------------
// listCanvasResources
// ---------------------------------------------------------------------------

describe("listCanvasResources", () => {
  it("lists svg + json URIs for non-expired sessions", () => {
    const entries = listCanvasResources([fakeSession("bmsess_a")], NOW);
    expect(entries.map((e) => e.uri)).toEqual([
      "tshaipau://canvas/bmsess_a/svg",
      "tshaipau://canvas/bmsess_a/json"
    ]);
    expect(entries.map((e) => e.mimeType)).toEqual(["image/svg+xml", "application/json"]);
    // Every entry must carry a human-readable name (MCP Resource requirement).
    for (const e of entries) expect(e.name.length).toBeGreaterThan(0);
  });

  it("excludes sessions whose TTL has elapsed", () => {
    const expired = fakeSession("bmsess_old", { createdAt: NOW - TTL_MS - 1 });
    const fresh = fakeSession("bmsess_new", { createdAt: NOW - TTL_MS }); // exactly at TTL boundary → not expired
    const uris = listCanvasResources([expired, fresh], NOW).map((e) => e.uri);
    expect(uris).not.toContain("tshaipau://canvas/bmsess_old/svg");
    expect(uris).toContain("tshaipau://canvas/bmsess_new/svg");
  });

  it("omits the report URI when the session has no report", () => {
    const uris = listCanvasResources([fakeSession("bmsess_a")], NOW).map((e) => e.uri);
    expect(uris.some((u) => u.startsWith("tshaipau://report/"))).toBe(false);
  });

  it("emits the report URI only when session.report exists (Q3: no dead URIs)", () => {
    const withReport = fakeSession("bmsess_r", { reportHtml: "<html>報告</html>" });
    const entries = listCanvasResources([withReport], NOW);
    const report = entries.find((e) => e.uri === "tshaipau://report/bmsess_r/latest.html");
    expect(report).toBeDefined();
    expect(report?.mimeType).toBe("text/html");
  });
});

// ---------------------------------------------------------------------------
// readResourceUri
// ---------------------------------------------------------------------------

describe("readResourceUri", () => {
  const session = fakeSession("bmsess_read", { reportHtml: "<html><body>最新報告內容</body></html>" });
  const lookup = lookupOf([session]);

  it("reads the canvas svg resource", () => {
    const { mimeType, text } = readResourceUri("tshaipau://canvas/bmsess_read/svg", lookup);
    expect(mimeType).toBe("image/svg+xml");
    expect(text.startsWith("<svg")).toBe(true);
  });

  it("reads the canvas json resource", () => {
    const { mimeType, text } = readResourceUri("tshaipau://canvas/bmsess_read/json", lookup);
    expect(mimeType).toBe("application/json");
    const parsed = JSON.parse(text) as { session_handle: string; blocks: Record<string, unknown[]> };
    expect(parsed.session_handle).toBe("bmsess_read");
    expect(Object.keys(parsed.blocks)).toHaveLength(9);
  });

  it("reads the latest report html resource", () => {
    const { mimeType, text } = readResourceUri("tshaipau://report/bmsess_read/latest.html", lookup);
    expect(mimeType).toBe("text/html");
    expect(text).toContain("最新報告內容");
  });

  it("throws ResourceNotFoundError for an unknown handle", () => {
    expect(() => readResourceUri("tshaipau://canvas/bmsess_nope/svg", lookup)).toThrow(
      ResourceNotFoundError
    );
    expect(() => readResourceUri("tshaipau://report/bmsess_nope/latest.html", lookup)).toThrow(
      ResourceNotFoundError
    );
  });

  it("throws ResourceNotFoundError for an unknown URI shape", () => {
    expect(() => readResourceUri("tshaipau://bogus/bmsess_read", lookup)).toThrow(ResourceNotFoundError);
    expect(() => readResourceUri("https://example.com/x", lookup)).toThrow(ResourceNotFoundError);
    expect(() => readResourceUri("tshaipau://canvas/bmsess_read/png", lookup)).toThrow(ResourceNotFoundError);
  });

  it("throws ResourceNotFoundError when the canvas is null", () => {
    const bare = fakeSession("bmsess_bare", { withCanvas: false });
    expect(() => readResourceUri("tshaipau://canvas/bmsess_bare/svg", lookupOf([bare]))).toThrow(
      ResourceNotFoundError
    );
    expect(() => readResourceUri("tshaipau://canvas/bmsess_bare/json", lookupOf([bare]))).toThrow(
      ResourceNotFoundError
    );
  });

  it("throws ResourceNotFoundError when the report is absent", () => {
    expect(() =>
      readResourceUri("tshaipau://report/bmsess_read/latest.html", lookupOf([fakeSession("bmsess_read", { withCanvas: false })]))
    ).toThrow(ResourceNotFoundError);
  });
});

// ---------------------------------------------------------------------------
// End-to-end through createServer + InMemoryTransport
// ---------------------------------------------------------------------------

async function connectTestClient(): Promise<{ client: Client; server: ReturnType<typeof createServer> }> {
  const server = createServer();
  const client = new Client({ name: "resources-test-client", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  await client.request(
    {
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "resources-test-client", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { client, server };
}

describe("e2e: resources over InMemoryTransport", () => {
  it("resources/list exposes live-session URIs and hides expired ones", async () => {
    const { client } = await connectTestClient();
    // Live session with a canvas, created through the real tool path.
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "e2e 圖板", industry: "SaaS" }
    });
    const liveHandle = (created.structuredContent as { session_handle: string }).session_handle;
    // Expired session planted directly in the store.
    const deadHandle = createSession();
    const dead = getSession(deadHandle);
    if (!dead) throw new Error("session not created");
    dead.createdAt = Date.now() - TTL_MS - 1;

    const { resources } = await client.listResources();
    const uris = resources.map((r) => r.uri);
    expect(uris).toContain(`tshaipau://canvas/${liveHandle}/svg`);
    expect(uris).toContain(`tshaipau://canvas/${liveHandle}/json`);
    expect(uris.some((u) => u.includes(deadHandle))).toBe(false);
    // No report generated yet → no report URI (Q3: no dead URIs).
    expect(uris.some((u) => u.startsWith("tshaipau://report/"))).toBe(false);
  });

  it("resources/read returns svg/json contents and maps not-found to InvalidParams", async () => {
    const { client } = await connectTestClient();
    const created = await client.callTool({
      name: "bm_canvas_create",
      arguments: { title: "e2e 讀取", industry: "顧問" }
    });
    const handle = (created.structuredContent as { session_handle: string }).session_handle;

    const svg = await client.readResource({ uri: `tshaipau://canvas/${handle}/svg` });
    expect(svg.contents).toHaveLength(1);
    expect(svg.contents[0].mimeType).toBe("image/svg+xml");
    expect(svg.contents[0].text.startsWith("<svg")).toBe(true);

    const json = await client.readResource({ uri: `tshaipau://canvas/${handle}/json` });
    expect(json.contents[0].mimeType).toBe("application/json");
    expect(() => JSON.parse(json.contents[0].text)).not.toThrow();

    // Not-found follows the SDK convention: McpError with InvalidParams.
    await expect(client.readResource({ uri: "tshaipau://canvas/bmsess_nope/svg" })).rejects.toMatchObject({
      code: ErrorCode.InvalidParams
    });
  });

  it("does not change the tool count (resources are not tools)", async () => {
    const { client } = await connectTestClient();
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(19);
  });
});
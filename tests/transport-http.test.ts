/**
 * tests/transport-http.test.ts — v1.6 Task A (design: docs/superwagui/specs/
 * 2026-12-29-v1.6-transport-pi-design.md §A「transport 雙模式」).
 *
 * RED→GREEN coverage (design 測試計畫):
 *   1. startHttpServer({ port: 0 }) → ephemeral port; POST initialize →
 *      200 + Mcp-Session-Id header + serverInfo.name = tshaipau.
 *   2. Two initialize POSTs → distinct session ids (one McpServer instance
 *      per transport session).
 *   3. SDK StreamableHTTPClientTransport full session → tools/list = 22
 *      tools, prompts/list = 4 prompts.
 *   4. resolveOptions: stdio default; --transport flag beats
 *      TSHAIPAU_TRANSPORT env; env fallback for host/port; invalid values
 *      throw.
 *   5. isLoopback: 127.x/localhost/::1 true; 0.0.0.0/external false.
 *
 * stdio 回归：既有 suite（e2e/server tests） unchanged — 不在此檔重測。
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { startHttpServer } from "../src/server.js";
import { resolveOptions, isLoopback } from "../src/index.js";

const INITIALIZE_BODY = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "transport-http-test", version: "0.0.0" }
  }
};

function postInit(url: string): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream"
    },
    body: JSON.stringify(INITIALIZE_BODY)
  });
}

describe("startHttpServer — Streamable HTTP transport (stateful)", () => {
  let handle: { url: string; port: number; close: () => Promise<void> };

  beforeAll(async () => {
    handle = await startHttpServer({ host: "127.0.0.1", port: 0 });
  });

  afterAll(async () => {
    await handle.close();
  });

  it("POST initialize → 200 + Mcp-Session-Id header + serverInfo", async () => {
    const res = await postInit(handle.url);
    expect(res.status).toBe(200);
    const sessionId = res.headers.get("mcp-session-id");
    expect(sessionId).toBeTruthy();
    const body = await res.json();
    expect(body.result.serverInfo.name).toBe("tshaipau");
    expect(body.result.protocolVersion).toBeTruthy();
  });

  it("two initialize POSTs → distinct session ids (per-session McpServer)", async () => {
    const [a, b] = await Promise.all([postInit(handle.url), postInit(handle.url)]);
    const sidA = a.headers.get("mcp-session-id");
    const sidB = b.headers.get("mcp-session-id");
    await a.json();
    await b.json();
    expect(sidA).toBeTruthy();
    expect(sidB).toBeTruthy();
    expect(sidA).not.toBe(sidB);
  });

  it("SDK client session: 25 tools + 4 prompts over HTTP", async () => {
    const client = new Client({ name: "transport-http-test", version: "0.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL(handle.url));
    await client.connect(transport);
    try {
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(25);
      const { prompts } = await client.listPrompts();
      expect(prompts).toHaveLength(4);
    } finally {
      await client.close();
    }
  });
});

describe("startHttpServer — v2.1 R1 sweep timer lifecycle", () => {
  it("arms an hourly unref'd interval on start and clears it on close()", async () => {
    const realSetInterval = globalThis.setInterval;
    const realClearInterval = globalThis.clearInterval;
    const armed: Array<{ handle: ReturnType<typeof realSetInterval>; delay: number | undefined; unrefed: boolean }> = [];
    const cleared: Array<ReturnType<typeof realSetInterval>> = [];
    globalThis.setInterval = ((fn: (...args: unknown[]) => void, delay?: number) => {
      const t = realSetInterval(fn, delay);
      const entry = { handle: t, delay, unrefed: false };
      const realUnref = t.unref.bind(t);
      t.unref = () => {
        entry.unrefed = true;
        return realUnref();
      };
      armed.push(entry);
      return t;
    }) as typeof globalThis.setInterval;
    globalThis.clearInterval = ((t?: ReturnType<typeof realSetInterval>) => {
      if (t) cleared.push(t);
      return realClearInterval(t);
    }) as typeof globalThis.clearInterval;
    try {
      const handle = await startHttpServer({ host: "127.0.0.1", port: 0 });
      await handle.close();
    } finally {
      globalThis.setInterval = realSetInterval;
      globalThis.clearInterval = realClearInterval;
    }
    const sweep = armed.find((a) => a.delay === 60 * 60 * 1000);
    expect(sweep, "startHttpServer must arm an hourly sweep interval").toBeTruthy();
    expect(sweep!.unrefed, "the sweep timer must be unref'd (never holds the process open)").toBe(true);
    expect(cleared, "close() must clear the sweep timer").toContain(sweep!.handle);
  });
});

describe("resolveOptions — CLI/env transport selection", () => {
  it("defaults to stdio on 127.0.0.1:3000", () => {
    expect(resolveOptions([], {})).toEqual({
      transport: "stdio",
      host: "127.0.0.1",
      port: 3000
    });
  });

  it("--transport flag beats TSHAIPAU_TRANSPORT env", () => {
    const opts = resolveOptions(["--transport", "http"], { TSHAIPAU_TRANSPORT: "stdio" });
    expect(opts.transport).toBe("http");
  });

  it("falls back to TSHAIPAU_* env when no flags", () => {
    const opts = resolveOptions([], {
      TSHAIPAU_TRANSPORT: "http",
      TSHAIPAU_HOST: "0.0.0.0",
      TSHAIPAU_PORT: "8080"
    });
    expect(opts).toEqual({ transport: "http", host: "0.0.0.0", port: 8080 });
  });

  it("--host/--port flags beat env", () => {
    const opts = resolveOptions(["--host", "127.0.0.5", "--port", "9090"], {
      TSHAIPAU_HOST: "0.0.0.0",
      TSHAIPAU_PORT: "8080"
    });
    expect(opts).toEqual({ transport: "stdio", host: "127.0.0.5", port: 9090 });
  });

  it("rejects invalid transport / port values", () => {
    expect(() => resolveOptions(["--transport", "grpc"], {})).toThrow(/transport/i);
    expect(() => resolveOptions([], { TSHAIPAU_TRANSPORT: "sse" })).toThrow(/transport/i);
    expect(() => resolveOptions(["--port", "abc"], {})).toThrow(/port/i);
    expect(() => resolveOptions(["--port", "70000"], {})).toThrow(/port/i);
  });
});

describe("isLoopback", () => {
  it("accepts loopback hosts", () => {
    for (const host of ["127.0.0.1", "127.0.0.53", "localhost", "::1"]) {
      expect(isLoopback(host)).toBe(true);
    }
  });

  it("rejects non-loopback hosts", () => {
    for (const host of ["0.0.0.0", "192.168.1.10", "example.com", ""]) {
      expect(isLoopback(host)).toBe(false);
    }
  });
});
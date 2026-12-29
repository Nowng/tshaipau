/**
 * tests/report.test.ts — v1.1 Task 4: bm_report_generate / bm_report_finalize.
 *
 * Covers the Task 4 brief's Step 1 checklist:
 *   - generate → html contains `<svg`, the 9 block titles, an inline `<style>`,
 *     and no external resource references (no http(s) src/href);
 *   - version increments on each generate (second generate → 2);
 *   - generate after finalize → 4001 Report_Already_Finalized (v1.6.1 split);
 *   - finalize without a prior generate → 4001 Report_Not_Generated (v1.6.1 split);
 *   - finalize → finalized=true + ISO finalized_at;
 *   - unknown session → 4003 for both tools;
 *   - item text with HTML-special characters is escaped (no unescaped <script>).
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createCanvas } from "../src/engine/canvas_manager.js";
import {
  escapeHtml,
  generateReportHtml,
  REPORT_BLOCK_ORDER
} from "../src/engine/report_html.js";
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

/** Assign items directly to a block — the report renderer is a pure reader of
 *  the Canvas shape, so we bypass updateBlock's integrity audits on purpose. */
function withItems(canvas: Canvas, key: BLOCK_KEY, texts: string[]): Canvas {
  canvas.blocks[key] = texts.map((text, i) => ({ id: `item-${i + 1}`, text }));
  return canvas;
}

const BOGUS_HANDLE = "bmsess_00000000-0000-4000-8000-000000000000";

/** The 9 繁體中文 block labels, in canonical top-row → bottom-row order. */
const BLOCK_TITLES = [
  "關鍵夥伴",
  "關鍵活動",
  "價值主張",
  "顧客關係",
  "目標客群",
  "關鍵資源",
  "通路",
  "收益流",
  "成本結構"
] as const;

/** True when a src/href attribute points at an external (http(s) or
 *  protocol-relative) resource. The SVG's xmlns URL is an attribute namespace,
 *  not a resource load, so it is deliberately not matched. */
const EXTERNAL_REF = /(?:src|href)\s*=\s*["'][^"']*(?:https?:)?\/\//i;

/** True when value is a canonical ISO-8601 timestamp string. */
function isIsoTimestamp(value: string): boolean {
  return !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value;
}

// ---------------------------------------------------------------------------
// Engine: generateReportHtml / escapeHtml (pure string assembly)
// ---------------------------------------------------------------------------

describe("generateReportHtml (engine, pure)", () => {
  it("renders a single-file HTML with embedded SVG, 9 block titles, inline style, and no external resources", () => {
    const { handle, canvas } = seededSession();
    const session = getSession(handle);
    if (!session) throw new Error("session not created");
    withItems(canvas, "KEY_PARTNERS", ["夥伴甲", "夥伴乙"]);
    withItems(canvas, "VALUE_PROPOSITION", ["更快地上線"]);

    const html = generateReportHtml(session);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    // Embedded SVG canvas from Task 3.
    expect(html).toContain("<svg");
    // 9 block titles (繁中) — each label must appear.
    for (const title of BLOCK_TITLES) {
      expect(html).toContain(title);
    }
    // Inline <style> with A4 print rules — no external stylesheet.
    expect(html).toContain("<style>");
    expect(html).toContain("@media print");
    expect(html).toContain("size: A4");
    // No external resources: no http(s)/protocol-relative src/href, no <script>, no <link>.
    expect(html).not.toMatch(EXTERNAL_REF);
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<link");
  });

  it("exports the block-order constant in canonical top-row → bottom-row order", () => {
    expect(REPORT_BLOCK_ORDER).toEqual([
      "KEY_PARTNERS",
      "KEY_ACTIVITIES",
      "VALUE_PROPOSITION",
      "CUSTOMER_RELATIONSHIPS",
      "CUSTOMER_SEGMENTS",
      "KEY_RESOURCES",
      "CHANNELS",
      "REVENUE_STREAMS",
      "COST_STRUCTURE"
    ]);
  });

  it("escapes item text containing <script> and & (injection protection)", () => {
    const handle = createSession();
    const session = getSession(handle);
    if (!session) throw new Error("session not created");
    const canvas = createCanvas(session, { title: "測試專案", industry: "SaaS" });
    session.canvas = canvas;
    withItems(canvas, "VALUE_PROPOSITION", [
      "<script>alert('x&y')</script>",
      "A & B"
    ]);

    const html = generateReportHtml(session);
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&amp;");
    expect(html).not.toContain("<script");
  });

  it("escapeHtml escapes the five HTML-significant characters", () => {
    expect(escapeHtml(`<b>"a" & 'c'</b>`)).toBe(
      "&lt;b&gt;&quot;a&quot; &amp; &#39;c&#39;&lt;/b&gt;"
    );
  });

  it("throws when the session has no canvas", () => {
    const handle = createSession();
    const session = getSession(handle);
    if (!session) throw new Error("session not created");
    expect(() => generateReportHtml(session)).toThrow(/canvas/i);
  });
});

// ---------------------------------------------------------------------------
// Tool level: bm_report_generate / bm_report_finalize
// ---------------------------------------------------------------------------

describe("bm_report_generate / bm_report_finalize (tool level)", () => {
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

  it("bm_report_generate returns { status, version, generated_at, html }", async () => {
    const { handle } = seededSession();
    const { server, client } = await connectTestClient();
    try {
      const result = await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      const structured = result.structuredContent as Record<string, unknown>;
      expect(structured.status).toBe("SUCCESS");
      expect(structured.version).toBe(1);
      expect(isIsoTimestamp(structured.generated_at as string)).toBe(true);
      expect(typeof structured.html).toBe("string");
      expect(structured.html as string).toContain("<svg");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("increments version on each generate (second generate → 2)", async () => {
    const { handle } = seededSession();
    const { server, client } = await connectTestClient();
    try {
      const first = await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      expect((first.structuredContent as Record<string, unknown>).version).toBe(1);

      const second = await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      const secondStructured = second.structuredContent as Record<string, unknown>;
      expect(secondStructured.version).toBe(2);
      expect(secondStructured.html as string).toContain("<svg");

      const session = getSession(handle);
      expect(session?.report?.version).toBe(2);
      expect(session?.report?.finalized).toBe(false);
      expect(session?.report?.finalized_at).toBeNull();
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("rejects generate after finalize with 4001 Report_Already_Finalized", async () => {
    const { handle } = seededSession();
    const { server, client } = await connectTestClient();
    try {
      await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      await client.callTool({
        name: "bm_report_finalize",
        arguments: { session_handle: handle }
      });
      const err = await client
        .callTool({
          name: "bm_report_generate",
          arguments: { session_handle: handle }
        })
        .then(
          () => null,
          (e: unknown) => e
        );
      expect(err).toMatchObject({ code: 4001 });
      expect((err as Error).message).toContain("Report_Already_Finalized");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("rejects finalize without a prior generate with 4001 Report_Not_Generated", async () => {
    const { handle } = seededSession();
    const { server, client } = await connectTestClient();
    try {
      const err = await client
        .callTool({
          name: "bm_report_finalize",
          arguments: { session_handle: handle }
        })
        .then(
          () => null,
          (e: unknown) => e
        );
      expect(err).toMatchObject({ code: 4001 });
      expect((err as Error).message).toContain("Report_Not_Generated");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("bm_report_finalize locks the report: finalized=true + ISO finalized_at", async () => {
    const { handle } = seededSession();
    const { server, client } = await connectTestClient();
    try {
      await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      const result = await client.callTool({
        name: "bm_report_finalize",
        arguments: { session_handle: handle }
      });
      const structured = result.structuredContent as Record<string, unknown>;
      expect(structured.status).toBe("SUCCESS");
      expect(structured.version).toBe(1);
      expect(isIsoTimestamp(structured.finalized_at as string)).toBe(true);

      const session = getSession(handle);
      expect(session?.report?.finalized).toBe(true);
      expect(isIsoTimestamp(session?.report?.finalized_at ?? "")).toBe(true);
      expect(session?.report?.version).toBe(1);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("re-finalize is idempotent: original finalized_at + already_finalized: true, no re-stamp", async () => {
    const { handle } = seededSession();
    const { server, client } = await connectTestClient();
    try {
      await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      const first = await client.callTool({
        name: "bm_report_finalize",
        arguments: { session_handle: handle }
      });
      const firstStructured = first.structuredContent as Record<string, unknown>;
      const firstAt = firstStructured.finalized_at as string;
      // First finalize carries no idempotence flag (shape unchanged).
      expect(firstStructured.already_finalized).toBeUndefined();

      // Gap so a re-stamp would necessarily produce a different ISO string.
      await new Promise((resolve) => setTimeout(resolve, 5));
      const second = await client.callTool({
        name: "bm_report_finalize",
        arguments: { session_handle: handle }
      });
      const secondStructured = second.structuredContent as Record<string, unknown>;
      expect(secondStructured.status).toBe("SUCCESS");
      expect(secondStructured.already_finalized).toBe(true);
      expect(secondStructured.finalized_at).toBe(firstAt);

      const session = getSession(handle);
      expect(session?.report?.finalized_at).toBe(firstAt);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("surfaces 4003 Session_Not_Found for unknown sessions on both tools (v1.6.1 split)", async () => {
    const { server, client } = await connectTestClient();
    try {
      const errGen = await client
        .callTool({
          name: "bm_report_generate",
          arguments: { session_handle: BOGUS_HANDLE }
        })
        .then(
          () => null,
          (e: unknown) => e
        );
      expect(errGen).toMatchObject({ code: 4003 });
      expect((errGen as Error).message).toContain("Session_Not_Found");
      const errFin = await client
        .callTool({
          name: "bm_report_finalize",
          arguments: { session_handle: BOGUS_HANDLE }
        })
        .then(
          () => null,
          (e: unknown) => e
        );
      expect(errFin).toMatchObject({ code: 4003 });
      expect((errFin as Error).message).toContain("Session_Not_Found");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("escapes hostile item text end-to-end through bm_report_generate", async () => {
    const { handle, canvas } = seededSession();
    withItems(canvas, "VALUE_PROPOSITION", [
      "<script>alert('x&y')</script>",
      "A & B"
    ]);
    const { server, client } = await connectTestClient();
    try {
      const result = await client.callTool({
        name: "bm_report_generate",
        arguments: { session_handle: handle }
      });
      const html = (result.structuredContent as Record<string, unknown>).html as string;
      expect(html).toContain("&lt;script&gt;");
      expect(html).toContain("&amp;");
      expect(html).not.toContain("<script");
    } finally {
      await client.close();
      await server.close();
    }
  });
});
/**
 * tests/tools.test.ts — Task 2 (Phase B): MCP round trips for the new
 * bm_pattern_neighbors tool and the cross-library bm_pattern_search parameters.
 *
 * The pre-existing bm_pattern_search round trips live in
 * tests/pattern_db.test.ts (the brief's "extend tests/tools.test.ts" referred
 * to this coverage; the file did not exist yet, so it is created here).
 */
import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { registerPatternTools } from "../src/handlers/tools.js";
import type { PatternHit } from "../src/engine/pattern_db.js";

async function connectTestClient(): Promise<{ server: McpServer; client: Client }> {
  const server = new McpServer({ name: "test-server", version: "0.0.1" });
  registerPatternTools(server);

  const client = new Client({ name: "test-client", version: "0.0.1" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  await client.request(
    {
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "test-client", version: "0.0.1" }
      }
    },
    InitializeResultSchema
  );

  return { client, server };
}

describe("bm_pattern_neighbors tool (MCP round trips)", () => {
  it("is discoverable in tools/list", async () => {
    const { server, client } = await connectTestClient();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain("bm_pattern_neighbors");
    await client.close();
    await server.close();
  });

  it("happy path: PAT_01 returns the full pattern + db_source + resolved neighbors", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_neighbors", arguments: { pat_id: "PAT_01" } });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.pat_id).toBe("PAT_01");
    const pattern = sc.pattern as Record<string, unknown>;
    expect(pattern.db_source).toBe("gassmann55");
    expect(pattern.name_zh).toBe("附加商業模式");
    expect(typeof pattern.name_en).toBe("string");
    expect(pattern.dimension).toBe("What");
    expect(typeof pattern.core_concept).toBe("string");
    expect(Array.isArray(pattern.representative_companies)).toBe(true);
    expect(Array.isArray(pattern.decoupling_stages)).toBe(true);
    expect(pattern.edges).toBeDefined();
    const neighbors = sc.neighbors as {
      combines_well_with: { pat_id: string; name_zh: string; concept: string }[];
      opposite_to: { pat_id: string; name_zh: string; concept: string }[];
    };
    expect(neighbors.combines_well_with).toHaveLength(1);
    expect(neighbors.combines_well_with[0]).toMatchObject({ pat_id: "PAT_31", name_zh: "平價服務模式" });
    expect(neighbors.combines_well_with[0].concept.trim().length).toBeGreaterThan(0);
    expect(neighbors.opposite_to).toHaveLength(1);
    expect(neighbors.opposite_to[0]).toMatchObject({ pat_id: "PAT_15", name_zh: "固定費用模式" });
    expect(neighbors.opposite_to[0].concept.trim().length).toBeGreaterThan(0);
    await client.close();
    await server.close();
  });

  it("pat_id query is case-insensitive: pat_18 resolves to PAT_18 (Why, Evaluate+Pay)", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_neighbors", arguments: { pat_id: "pat_18" } });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.pat_id).toBe("PAT_18");
    const pattern = sc.pattern as Record<string, unknown>;
    expect(pattern.dimension).toBe("Why");
    expect(pattern.decoupling_stages).toEqual(["Evaluate", "Pay"]);
    await client.close();
    await server.close();
  });

  it("empty neighbor lists are a SUCCESS, not an error (PAT_29 has no edges)", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_neighbors", arguments: { pat_id: "PAT_29" } });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.neighbors).toEqual({ combines_well_with: [], opposite_to: [] });
    await client.close();
    await server.close();
  });

  it("unknown pat_id surfaces JSON-RPC error 4002 Pattern_NotFound", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({ name: "bm_pattern_neighbors", arguments: { pat_id: "PAT_99" } })
    ).rejects.toMatchObject({ code: 4002 });
    await client.close();
    await server.close();
  });

  it("invalid input surfaces JSON-RPC error -32602", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({ name: "bm_pattern_neighbors", arguments: { pat_id: 123 } })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await expect(
      client.callTool({ name: "bm_pattern_neighbors", arguments: {} })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });
});

describe("bm_pattern_search cross-library parameters (MCP round trips)", () => {
  it("default call merges both libraries: count 76 with db_source on every hit", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({ name: "bm_pattern_search", arguments: {} });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.status).toBe("SUCCESS");
    expect(sc.count).toBe(76); // 21 biglist21 + 55 gassmann55
    expect(sc.source).toBe("all");
    const patterns = sc.patterns as PatternHit[];
    expect(patterns[0].model_id_name).toBe("免費增值 (Freemium)"); // biglist side first, unchanged
    for (const p of patterns) {
      expect(["biglist21", "gassmann55"]).toContain(p.db_source);
    }
    await client.close();
    await server.close();
  });

  it("source \"gassmann55\" returns exactly the 55 KB patterns", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({
      name: "bm_pattern_search",
      arguments: { source: "gassmann55" }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.count).toBe(55);
    expect(sc.source).toBe("gassmann55");
    for (const p of sc.patterns as PatternHit[]) {
      expect(p.db_source).toBe("gassmann55");
    }
    await client.close();
    await server.close();
  });

  it("dimension filter applies to gassmann55 only: Who → 10 hits", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({
      name: "bm_pattern_search",
      arguments: { dimension: "Who" }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.count).toBe(10);
    expect(sc.dimension).toBe("Who");
    for (const p of sc.patterns as PatternHit[]) {
      expect(p.db_source).toBe("gassmann55");
    }
    await client.close();
    await server.close();
  });

  it("pat_id query returns the single pattern with neighbors", async () => {
    const { server, client } = await connectTestClient();
    const result = await client.callTool({
      name: "bm_pattern_search",
      arguments: { pat_id: "PAT_01" }
    });
    const sc = result.structuredContent as Record<string, unknown>;
    expect(sc.count).toBe(1);
    expect(sc.pat_id).toBe("PAT_01");
    const patterns = sc.patterns as (PatternHit & { neighbors?: unknown })[];
    expect(patterns[0].pat_id).toBe("PAT_01");
    expect(patterns[0].neighbors).toBeDefined();
    await client.close();
    await server.close();
  });

  it("unknown pat_id via search surfaces 4002", async () => {
    const { server, client } = await connectTestClient();
    await expect(
      client.callTool({ name: "bm_pattern_search", arguments: { pat_id: "PAT_99" } })
    ).rejects.toMatchObject({ code: 4002 });
    await client.close();
    await server.close();
  });
});

/**
 * tests/prompts_ext.test.ts — Task 4 (Phase D): the bm_pattern_browse prompt
 * plus the edge-driven recombination hint in bm_pivot_strategy.
 *
 * Covers:
 *   - prompts/list exposes bm_pattern_browse next to the 3 SOP prompts;
 *   - unfiltered render lists all 55 patterns as a
 *     `PAT_XX | 中文名 | 英文名 | 維度 | 一句概念` table (sorted by PAT
 *     number) so conversations can cite patterns by id;
 *   - the optional dimension filter (Who/What/How/Why) narrows the table to
 *     exactly that dimension's cards;
 *   - an invalid dimension surfaces JSON-RPC -32602 (SDK validates the
 *     registered argsSchema);
 *   - bm_pivot_strategy Step 2 prefers pattern pairs linked by graph edges
 *     (COMBINES_WELL_WITH / OPPOSITE_TO) via bm_pattern_neighbors.
 */
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ErrorCode, InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createServer } from "../src/server.js";
import { loadGassmann55 } from "../src/engine/pattern_db.js";
import { DIMENSIONS, type DIMENSION } from "../src/schema/bm_schemas.js";

const GASSMANN_COUNT = 55;

async function connectPromptClient(): Promise<{ client: Client; server: ReturnType<typeof createServer> }> {
  const server = createServer();
  const client = new Client({ name: "prompts-ext-client", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport)
  ]);
  await client.request(
    {
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "prompts-ext-client", version: "0.0.0" }
      }
    },
    InitializeResultSchema
  );
  return { client, server };
}

async function getPromptText(client: Client, name: string, args?: Record<string, unknown>): Promise<string> {
  const result = await client.getPrompt(args ? { name, arguments: args } : { name });
  const first = result.messages[0];
  expect(first.role).toBe("user");
  const content = first.content as { type: string; text: string };
  expect(content.type).toBe("text");
  return content.text;
}

/** Rows of the index table: lines shaped `PAT_XX | … | … | … | …`, split on "|". */
function tableRows(text: string): string[][] {
  return text
    .split("\n")
    .filter((line) => /^PAT_\d+ \|/.test(line))
    .map((line) => line.split("|").map((cell) => cell.trim()));
}

describe("e2e: bm_pattern_browse prompt (Task 4)", () => {
  it("prompts/list exposes bm_pattern_browse next to the 3 SOP prompts", async () => {
    const { server, client } = await connectPromptClient();
    const { prompts } = await client.listPrompts();
    const names = prompts.map((p) => p.name);
    expect(names).toHaveLength(4);
    expect(names).toContain("bm_pattern_browse");
    expect(names).toContain("bm_workshop_facilitator");
    expect(names).toContain("bm_disruption_audit");
    expect(names).toContain("bm_pivot_strategy");
    await client.close();
    await server.close();
  });

  it("unfiltered browse renders all 55 patterns as a PAT-id table", async () => {
    const { server, client } = await connectPromptClient();
    const text = await getPromptText(client, "bm_pattern_browse");
    const cards = loadGassmann55();
    expect(cards).toHaveLength(GASSMANN_COUNT);

    const rows = tableRows(text);
    expect(rows).toHaveLength(GASSMANN_COUNT);
    const renderedIds = rows.map((cols) => cols[0]);
    for (const card of cards) {
      expect(renderedIds).toContain(card.pat_id);
    }
    // Row shape: PAT_XX | 中文名 | 英文名 | 維度 | 一句概念 — five filled cells.
    for (const cols of rows) {
      expect(cols).toHaveLength(5);
      expect(cols[0]).toMatch(/^PAT_\d+$/);
      expect(cols[1].length).toBeGreaterThan(0);
      expect(cols[2].length).toBeGreaterThan(0);
      expect(DIMENSIONS).toContain(cols[3] as DIMENSION);
      expect(cols[4].length).toBeGreaterThan(0);
    }
    // Sorted by PAT number for browsability.
    const numbers = renderedIds.map((id) => Number(id.slice(4)));
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    await client.close();
    await server.close();
  });

  it("dimension filter narrows the table to exactly that dimension", async () => {
    const { server, client } = await connectPromptClient();
    const cards = loadGassmann55();
    for (const dim of DIMENSIONS) {
      const expected = cards.filter((c) => c.dimension === dim);
      const text = await getPromptText(client, "bm_pattern_browse", { dimension: dim });
      const rows = tableRows(text);
      expect(rows, `dimension ${dim} row count`).toHaveLength(expected.length);
      const expectedIds = new Set(expected.map((c) => c.pat_id));
      for (const cols of rows) {
        expect(cols[3]).toBe(dim);
        expect(expectedIds.has(cols[0])).toBe(true);
      }
    }
    await client.close();
    await server.close();
  });

  it("invalid dimension surfaces JSON-RPC -32602", async () => {
    const { server, client } = await connectPromptClient();
    await expect(
      client.getPrompt({ name: "bm_pattern_browse", arguments: { dimension: "When" } })
    ).rejects.toMatchObject({ code: ErrorCode.InvalidParams });
    await client.close();
    await server.close();
  });

  it("bm_pivot_strategy prefers graph-edge-linked pattern pairs", async () => {
    const { server, client } = await connectPromptClient();
    const text = await getPromptText(client, "bm_pivot_strategy");
    expect(text).toContain("COMBINES_WELL_WITH");
    expect(text).toContain("OPPOSITE_TO");
    expect(text).toContain("bm_pattern_neighbors");
    await client.close();
    await server.close();
  });
});

// ---------------------------------------------------------------------------
// v2.1 R4 (bm-req-vpc-guidance): the facilitator SOP must route vague
// CUSTOMER_SEGMENTS / VALUE_PROPOSITION descriptions (PMF stage) into the
// VPC refinement flow instead of dead-ending on "追問痛點" alone.
// ---------------------------------------------------------------------------

describe("e2e: bm_workshop_facilitator VPC guidance (v2.1 R4)", () => {
  it("facilitator SOP guides PMF-stage CS/VP refinement through the VPC tools", async () => {
    const { server, client } = await connectPromptClient();
    const text = await getPromptText(client, "bm_workshop_facilitator");
    // Tool guidance: the two VPC tools must be named in the SOP body.
    expect(text).toContain("bm_vpc_update_block");
    expect(text).toContain("bm_vpc_render");
    // Customer-side VPC columns named in the guidance.
    expect(text).toContain("CUSTOMER_JOBS");
    expect(text).toContain("PAINS");
    expect(text).toContain("GAINS");
    // The trigger context (PMF stage / vague CS-VP) must be present.
    expect(text).toContain("PMF");
    await client.close();
    await server.close();
  });
});

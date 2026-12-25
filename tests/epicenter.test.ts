/**
 * tests/epicenter.test.ts — Task 3 (Phase C): epicenter→dimension mapping with
 * real PAT refs from gassmann55.json.
 *
 * Covers:
 *   - result.dimensions mapping: Customer-driven→Who, Offer-driven→What,
 *     Resource-driven→How, Finance-driven→Why, Multiple-epicenter-driven→all
 *     four (in DIMENSIONS order);
 *   - every pattern_refs entry is a real PAT_XX id from gassmann55.json;
 *   - pattern_details aligns 1:1 with pattern_refs (pat_id, non-empty
 *     name_zh, representative_companies array);
 *   - single-epicenter refs all come from the mapped dimension;
 *   - determinism (two identical calls are deep-equal);
 *   - legacy parity: angle format, canvas_hints coverage, constraint surfacing,
 *     Multiple-epicenter cross integration prefix;
 *   - MCP round trip exposes dimensions + PAT refs.
 */
import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { epicenterIdeation } from "../src/engine/recombination.js";
import { loadGassmann55 } from "../src/engine/pattern_db.js";
import { createSession } from "../src/engine/session.js";
import { registerRecombinationTools } from "../src/handlers/tools.js";
import { BLOCK_KEYS, EPICENTERS } from "../src/schema/bm_schemas.js";

const kb = loadGassmann55();
const PAT_IDS = new Set(kb.map((p) => p.pat_id));
const byPatId = new Map(kb.map((p) => [p.pat_id, p]));

/** The brief's epicenter→dimension mapping (Task 3). */
const EXPECTED_DIMENSIONS: Record<string, string[]> = {
  "Customer-driven": ["Who"],
  "Offer-driven": ["What"],
  "Resource-driven": ["How"],
  "Finance-driven": ["Why"],
  "Multiple-epicenter-driven": ["Who", "What", "How", "Why"]
};

const MAX_REFS_PER_DIRECTION = 5;

describe("epicenterIdeation — epicenter→dimension mapping", () => {
  it("maps each epicenter to its dimension(s) exactly", () => {
    for (const epicenter of EPICENTERS) {
      const result = epicenterIdeation(epicenter);
      expect(result.dimensions, epicenter).toEqual(EXPECTED_DIMENSIONS[epicenter]);
    }
  });

  it("every direction carries its mapped dimension (single-epicenter refs come from it)", () => {
    for (const epicenter of EPICENTERS) {
      if (epicenter === "Multiple-epicenter-driven") {
        continue; // covered by the Multiple test below
      }
      const expected = EXPECTED_DIMENSIONS[epicenter][0];
      const result = epicenterIdeation(epicenter);
      for (const direction of result.ideation_directions) {
        expect(direction.dimension, `${epicenter}/${direction.angle}`).toBe(expected);
        for (const ref of direction.pattern_refs) {
          expect(byPatId.get(ref)?.dimension, `${epicenter}: ref ${ref}`).toBe(expected);
        }
      }
    }
  });

  it("Multiple-epicenter-driven directions span all four dimensions", () => {
    const result = epicenterIdeation("Multiple-epicenter-driven");
    const dims = new Set(result.ideation_directions.map((d) => d.dimension));
    expect([...dims].sort()).toEqual(["How", "What", "Who", "Why"]);
    for (const direction of result.ideation_directions) {
      for (const ref of direction.pattern_refs) {
        expect(byPatId.get(ref)?.dimension, `Multiple: ref ${ref}`).toBe(direction.dimension);
      }
    }
  });
});

describe("epicenterIdeation — real PAT refs + pattern_details", () => {
  it("all pattern_refs across all 5 epicenters are real PAT_XX ids from gassmann55.json", () => {
    for (const epicenter of EPICENTERS) {
      const result = epicenterIdeation(epicenter);
      for (const direction of result.ideation_directions) {
        expect(direction.pattern_refs.length, epicenter).toBeGreaterThanOrEqual(1);
        expect(direction.pattern_refs.length, epicenter).toBeLessThanOrEqual(
          MAX_REFS_PER_DIRECTION
        );
        for (const ref of direction.pattern_refs) {
          expect(PAT_IDS, `${epicenter}: ${ref} is not a gassmann55 pat_id`).toContain(ref);
        }
      }
    }
  });

  it("pattern_details aligns 1:1 with pattern_refs (pat_id, name_zh, representative_companies)", () => {
    for (const epicenter of EPICENTERS) {
      const result = epicenterIdeation(epicenter);
      for (const direction of result.ideation_directions) {
        expect(direction.pattern_details.length).toBe(direction.pattern_refs.length);
        for (const [i, detail] of direction.pattern_details.entries()) {
          expect(detail.pat_id).toBe(direction.pattern_refs[i]);
          expect(detail.name_zh.trim().length).toBeGreaterThan(0);
          expect(Array.isArray(detail.representative_companies)).toBe(true);
          expect(detail.representative_companies.length).toBeGreaterThan(0);
          // Details must mirror the card in gassmann55.json.
          const card = byPatId.get(detail.pat_id)!;
          expect(detail.name_zh).toBe(card.name_zh);
          expect(detail.representative_companies).toEqual(card.representative_companies);
        }
      }
    }
  });

  it("is deterministic: two identical calls deep-equal", () => {
    for (const epicenter of EPICENTERS) {
      expect(epicenterIdeation(epicenter)).toEqual(epicenterIdeation(epicenter));
    }
  });
});

describe("epicenterIdeation — legacy parity", () => {
  it("Resource-driven directions still target KEY_RESOURCES / KEY_ACTIVITIES", () => {
    const result = epicenterIdeation("Resource-driven");
    const angles = result.ideation_directions.map((d) => d.angle).join("|");
    expect(angles).toContain("KEY_RESOURCES");
    expect(angles).toContain("KEY_ACTIVITIES");
  });

  it("canvas_hints still covers all 9 BLOCK_KEYS with non-empty strings", () => {
    for (const epicenter of EPICENTERS) {
      const result = epicenterIdeation(epicenter);
      expect(Object.keys(result.canvas_hints).sort()).toEqual([...BLOCK_KEYS].sort());
      for (const key of BLOCK_KEYS) {
        expect(result.canvas_hints[key].trim().length, `${epicenter}/${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("constraints are still surfaced in the canvas hints", () => {
    const result = epicenterIdeation("Offer-driven", ["預算上限 100 萬"]);
    expect(Object.values(result.canvas_hints).join("|")).toContain("預算上限 100 萬");
  });

  it("Multiple-epicenter-driven keeps the cross-epicenter angle prefix", () => {
    const result = epicenterIdeation("Multiple-epicenter-driven");
    for (const direction of result.ideation_directions) {
      expect(direction.angle.startsWith("跨震央整合：")).toBe(true);
    }
  });
});

describe("bm_epicenter_ideation — Task 3 MCP round trip", () => {
  it("returns dimensions, real PAT refs and pattern_details over the wire", async () => {
    const server = new McpServer({ name: "bm-orchestrator-server", version: "1.0.0" });
    registerRecombinationTools(server);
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
    const handle = createSession();
    for (const epicenter of EPICENTERS) {
      const result = await client.callTool({
        name: "bm_epicenter_ideation",
        arguments: { session_handle: handle, epicenter }
      });
      const sc = result.structuredContent as Record<string, unknown>;
      expect(sc.status).toBe("SUCCESS");
      expect(sc.dimensions, epicenter).toEqual(EXPECTED_DIMENSIONS[epicenter]);
      const directions = sc.ideation_directions as {
        angle: string;
        dimension: string;
        pattern_refs: string[];
        pattern_details: { pat_id: string; name_zh: string }[];
      }[];
      expect(directions.length).toBeGreaterThanOrEqual(1);
      for (const d of directions) {
        for (const ref of d.pattern_refs) {
          expect(PAT_IDS, `${epicenter}: ${ref}`).toContain(ref);
        }
        expect(d.pattern_details.map((x) => x.pat_id)).toEqual(d.pattern_refs);
      }
    }
    await client.close();
    await server.close();
  });
});

import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { InitializeResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createServer } from "../src/server.js";

describe("bm-orchestrator-server skeleton", () => {
  it("createServer() returns an MCP server instance", () => {
    const server = createServer();
    expect(server).toBeDefined();
    expect(typeof server.connect).toBe("function");
  });

  it("exposes serverInfo.name === 'bm-orchestrator-server' via initialize handshake", async () => {
    const server = createServer();
    const client = new Client({ name: "test-client", version: "0.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const result = await client.request(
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

    expect(result.serverInfo.name).toBe("bm-orchestrator-server");
    expect(result.serverInfo.version).toBe("1.0.0");

    await client.close();
    await server.close();
  });
});
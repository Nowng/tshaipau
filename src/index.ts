#!/usr/bin/env node
/**
 * src/index.ts — tshaipau MCP server entrypoint.
 *
 * v1.6 Task A (design: docs/superwagui/specs/2026-12-29-v1.6-transport-pi-design.md
 * §A「transport 雙模式」): transport selection —
 *   --transport stdio|http (default stdio), or env TSHAIPAU_TRANSPORT;
 *   CLI flags take precedence over env.
 *   http mode binds --host/--port or env TSHAIPAU_HOST/TSHAIPAU_PORT
 *   (defaults 127.0.0.1:3000) and warns on stderr for non-loopback binds
 *   (the server has no authentication).
 * stdio behaviour is unchanged (regression: existing test suite).
 *
 * main() is guarded: importing this module (e.g. from tests) does not start
 * the server.
 */
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer, startHttpServer } from "./server.js";

export interface TransportOptions {
  transport: "stdio" | "http";
  host: string;
  port: number;
}

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = 3000;

/** True for loopback bind addresses (127.0.0.0/8, "localhost", "::1"). */
export function isLoopback(host: string): boolean {
  if (host === "localhost" || host === "::1") return true;
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

/**
 * Resolve transport options: CLI flags win over TSHAIPAU_* env fallbacks.
 * Exported for tests (tests/transport-http.test.ts).
 */
export function resolveOptions(
  argv: string[] = process.argv.slice(2),
  env: NodeJS.ProcessEnv = process.env
): TransportOptions {
  const { values } = parseArgs({
    args: argv,
    options: {
      transport: { type: "string" },
      host: { type: "string" },
      port: { type: "string" }
    },
    allowPositionals: false
  });

  const transportRaw = values.transport ?? env.TSHAIPAU_TRANSPORT ?? "stdio";
  if (transportRaw !== "stdio" && transportRaw !== "http") {
    throw new Error(
      `invalid --transport value "${transportRaw}" (expected stdio|http)`
    );
  }

  const host = values.host ?? env.TSHAIPAU_HOST ?? DEFAULT_HOST;

  const portRaw = values.port ?? env.TSHAIPAU_PORT;
  let port = DEFAULT_PORT;
  if (portRaw !== undefined) {
    port = Number(portRaw);
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new Error(`invalid port "${portRaw}" (expected integer 0-65535)`);
    }
  }

  return { transport: transportRaw, host, port };
}

export async function main(
  argv: string[] = process.argv.slice(2),
  env: NodeJS.ProcessEnv = process.env
): Promise<void> {
  const opts = resolveOptions(argv, env);

  if (opts.transport === "http") {
    if (!isLoopback(opts.host)) {
      console.error(
        `[tshaipau] WARNING: binding non-loopback host "${opts.host}" — the server has no authentication; keep it behind a firewall/reverse proxy.`
      );
    }
    const handle = await startHttpServer({ host: opts.host, port: opts.port });
    console.error(
      `[tshaipau] Streamable HTTP listening on ${handle.url} (one McpServer per Mcp-Session-Id)`
    );
    await new Promise<void>((resolve) => {
      const shutdown = (): void => {
        void handle.close().then(resolve, resolve);
      };
      process.once("SIGINT", shutdown);
      process.once("SIGTERM", shutdown);
    });
    return;
  }

  const server = createServer();
  await server.connect(new StdioServerTransport());
}

const invokedDirectly =
  typeof process.argv[1] === "string" &&
  process.argv[1].length > 0 &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
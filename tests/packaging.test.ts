/**
 * packaging.test.ts — v1.1 Task 5: npm/Docker packaging as `tshaipau`,
 * extended by v1.6 Task D (pi one-command install), Task E (version),
 * v1.6.1 (bump to 1.6.1), v1.7 (bump to 1.7.0), v1.8 (bump to 1.8.0),
 * and v2.1 (bump to 2.1.0).
 *
 * Pinned behaviours:
 *   - package.json: name "tshaipau", version "2.1.0", bin.tshaipau points
 *     at dist/index.js (npm path untouched), files includes dist,
 *     scripts.prepublishOnly exists.
 *   - src/index.ts first line is the node shebang, so the built
 *     dist/index.js is directly executable as the bin entry.
 *   - src/server.ts reports version "2.1.0" (grep-style source assertion).
 *   - v1.6 pi install: package.json `pi` manifest section (mcp + skills
 *     globs, no extensions/cli per design YAGNI decision), "pi-package"
 *     keyword, bundle build script, esbuild as devDependency only,
 *     committed mcp.json registering the tshaipau server, skills glob
 *     resolving to the 4 committed SKILL.md files, and the committed
 *     zero-dependency bundle bin/tshaipau-mcp.mjs (shebang + version
 *     freshness + third KB-JSON candidate path in pattern_db.ts).
 *   - v1.6 bundle smoke: the committed bundle boots over stdio without
 *     node_modules assumptions, completes the initialize handshake, and
 *     exercises the lazy-loaded KB data path (bm_pattern_search returns
 *     the merged 76-pattern library; bm_pattern_browse renders Gassmann).
 *
 * All sources are read from disk at test time; dist/ is NOT required,
 * but bin/tshaipau-mcp.mjs IS (committed artifact).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Repo root, resolved relative to this test file (tests/ → ..). */
const root = new URL("..", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

describe("package.json packaging metadata", () => {
  it("is named tshaipau", () => {
    expect(pkg.name).toBe("tshaipau");
  });

  it("is at version 2.1.0", () => {
    expect(pkg.version).toBe("2.1.0");
  });

  it("exposes bin entry tshaipau → dist/index.js", () => {
    expect(pkg.bin?.tshaipau).toBe("dist/index.js");
  });

  it("ships dist in files", () => {
    expect(pkg.files).toContain("dist");
  });

  it("defines a prepublishOnly script", () => {
    expect(typeof pkg.scripts?.prepublishOnly).toBe("string");
    expect(pkg.scripts.prepublishOnly.length).toBeGreaterThan(0);
  });
});

describe("src/index.ts shebang", () => {
  it("first line is the node shebang", () => {
    const src = readFileSync(new URL("src/index.ts", root), "utf8");
    expect(src.split("\n")[0]).toBe("#!/usr/bin/env node");
  });
});

describe("src/server.ts version", () => {
  it("reports 2.1.0", () => {
    const src = readFileSync(new URL("src/server.ts", root), "utf8");
    expect(src).toMatch(/version:\s*"2\.1\.0"/);
  });
});

describe("pi install packaging (v1.6 Task D)", () => {
  it("declares the pi manifest section (mcp + skills only)", () => {
    // Design decision: no extensions/cli — tshaipau guidance lives in
    // skills + MCP prompts (YAGNI).
    expect(pkg.pi).toEqual({
      mcp: "./mcp.json",
      skills: ["./skills/*/SKILL.md"]
    });
  });

  it("is tagged pi-package in keywords", () => {
    expect(pkg.keywords).toContain("pi-package");
  });

  it("defines a bundle build script", () => {
    expect(typeof pkg.scripts?.bundle).toBe("string");
    expect(pkg.scripts.bundle.length).toBeGreaterThan(0);
  });

  it("keeps esbuild a devDependency only (zero runtime deps)", () => {
    expect(pkg.devDependencies?.esbuild).toBeTruthy();
    expect(pkg.dependencies?.esbuild).toBeFalsy();
  });

  it("registers the tshaipau MCP server in mcp.json", () => {
    const mcp = JSON.parse(readFileSync(new URL("mcp.json", root), "utf8"));
    expect(mcp.mcpServers?.tshaipau?.command).toBe(
      "~/.pi/agent/git/github.com/Nowng/tshaipau/bin/tshaipau-mcp.mjs"
    );
  });

  it("skills glob matches the 4 committed SKILL.md files", () => {
    const skillsDir = new URL("skills/", root);
    const matched = readdirSync(skillsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => existsSync(new URL(`skills/${name}/SKILL.md`, root)))
      .sort();
    expect(matched).toEqual([
      "bm-canvas-diagnosis",
      "bm-decoupling-stress-test",
      "bm-financial-validation",
      "bm-ideation-recombination"
    ]);
  });

  it("ships a committed bundle with shebang and current version", () => {
    const bundle = new URL("bin/tshaipau-mcp.mjs", root);
    expect(existsSync(bundle)).toBe(true);
    const src = readFileSync(bundle, "utf8");
    expect(src.split("\n")[0]).toBe("#!/usr/bin/env node");
    // Freshness: a version bump must force a re-bundle (design risk table).
    expect(src).toContain(pkg.version);
  });

  it("pattern_db.ts has the third bundle-layout KB candidate (../src/data/)", () => {
    const src = readFileSync(new URL("src/engine/pattern_db.ts", root), "utf8");
    expect(src).toMatch(/\.\.\/src\/data\//);
  });
});

describe("bundle smoke — stdio handshake + lazy KB data path (v1.6 Task D)", () => {
  it("boots the committed bundle, serves tools, and reads KB JSON from the repo clone", async () => {
    const bundlePath = fileURLToPath(new URL("bin/tshaipau-mcp.mjs", root));
    const child = spawn(process.execPath, [bundlePath], {
      stdio: ["pipe", "pipe", "pipe"]
    });

    const pending: Array<(msg: any) => void> = [];
    let buf = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      buf += chunk;
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        if (!line.trim()) continue;
        const cb = pending.shift();
        if (cb) cb(JSON.parse(line));
      }
    });
    const next = () => new Promise<any>((resolve) => pending.push(resolve));
    const send = (msg: Record<string, unknown>) =>
      child.stdin.write(JSON.stringify(msg) + "\n");

    try {
      send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "bundle-smoke", version: "0" }
        }
      });
      const init = await next();
      expect(init.result.serverInfo.name).toBe("tshaipau");
      expect(init.result.serverInfo.version).toBe(pkg.version);

      send({ jsonrpc: "2.0", method: "notifications/initialized" });

      // Exerciser 1: merged KB search — proves readDataFile resolves the
      // bundle-layout candidate (../src/data/) for patterns.json +
      // gassmann55.json.
      send({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "bm_pattern_search", arguments: {} }
      });
      const search = await next();
      expect(search.result?.structuredContent?.status).toBe("SUCCESS");
      expect(search.result?.structuredContent?.count).toBeGreaterThanOrEqual(76);

      // Exerciser 2: prompt rendering — proves the Gassmann index loads
      // and renders from the bundle layout.
      send({
        jsonrpc: "2.0",
        id: 3,
        method: "prompts/get",
        params: { name: "bm_pattern_browse" }
      });
      const browse = await next();
      expect(JSON.stringify(browse.result?.messages)).toContain("Gassmann");
    } finally {
      child.kill();
    }
  }, 30_000);
});
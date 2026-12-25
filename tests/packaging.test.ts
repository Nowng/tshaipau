/**
 * packaging.test.ts — v1.1 Task 5: npm/Docker packaging as `tshaipau`.
 *
 * Pinned behaviours:
 *   - package.json: name "tshaipau", version "1.1.0", bin.tshaipau points
 *     at dist/index.js, files includes dist, scripts.prepublishOnly exists.
 *   - src/index.ts first line is the node shebang, so the built
 *     dist/index.js is directly executable as the bin entry.
 *   - src/server.ts reports version "1.1.0" (grep-style source assertion).
 *
 * All sources are read from disk at test time; dist/ is NOT required.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/** Repo root, resolved relative to this test file (tests/ → ..). */
const root = new URL("..", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

describe("package.json packaging metadata", () => {
  it("is named tshaipau", () => {
    expect(pkg.name).toBe("tshaipau");
  });

  it("is at version 1.1.0", () => {
    expect(pkg.version).toBe("1.1.0");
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
  it("reports 1.1.0", () => {
    const src = readFileSync(new URL("src/server.ts", root), "utf8");
    expect(src).toMatch(/version:\s*"1\.1\.0"/);
  });
});
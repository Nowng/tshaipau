// Build the zero-dependency bundle that `pi install` users run without an
// npm install:
// - bin/tshaipau-mcp.mjs: the MCP server declared by the root mcp.json (pi.mcp)
//
// Why a committed bundle: `pi install git:<url>` clones the repo into
// ~/.pi/agent/git/github.com/<org>/<repo> and runs the command from the
// package.json `pi` section directly — node_modules does not exist in a bare
// clone, so the bundle must inline every runtime dependency (MCP SDK, zod).
// Pattern after superwagui's scripts/build-bundle.mjs.
//
// KB JSON data files are NOT inlined: readDataFile (src/engine/pattern_db.ts)
// resolves them relative to import.meta.url, and `pi install` always clones
// the full repo, so the git-tracked src/data/*.json is present via the third
// candidate path (../src/data/ from bin/). True portability (embedding the
// JSON into the bundle) is deferred until the bundle must leave the repo
// tree — see docs/superwagui/specs/2026-12-29-v1.6-transport-pi-design.md.
import { build } from "esbuild";
import { chmodSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

await build({
  absWorkingDir: root,
  entryPoints: [resolve(root, "src/index.ts")],
  outfile: resolve(root, "bin/tshaipau-mcp.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  logLevel: "info"
  // No banner shebang: esbuild preserves the entry file's own
  // "#!/usr/bin/env node" first line into the bundle output.
});

chmodSync(resolve(root, "bin/tshaipau-mcp.mjs"), 0o755);
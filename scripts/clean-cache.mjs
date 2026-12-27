import { existsSync, rmSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const mode = process.argv.includes("--full") ? "full" : "soft";

// Soft mode removes temporary build/test/QA/type caches safely without breaking an active `next start` server.
// Full mode (`--full`) also wipes `.next/` completely for a cold rebuild.
const softTargets = [
  ".next/cache",
  "tsconfig.tsbuildinfo",
  ".playwright-mcp",
  ".tmp-maps",
  "scripts/__pycache__",
  "node_modules/.cache",
  "coverage",
];

const fullTargets = [...softTargets, ".next"];
const targets = mode === "full" ? fullTargets : softTargets;

let removed = 0;
for (const rel of targets) {
  const fullPath = path.join(root, rel);
  if (!existsSync(fullPath)) continue;
  try {
    rmSync(fullPath, { recursive: true, force: true });
    console.log(`[clean-cache] removed ${rel}`);
    removed++;
  } catch (err) {
    console.warn(`[clean-cache] skipped ${rel} (in use): ${(err && err.message) || err}`);
  }
}

if (removed === 0) {
  console.log(`[clean-cache] already clean (${mode})`);
}

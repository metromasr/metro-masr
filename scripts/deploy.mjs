// Publish from a laptop: build the same tree the workflow builds (dist/) and
// copy it over docs/, which is the branch-publishing fallback. docs/preview is
// left alone. Once Pages publishes from Actions this is only the fallback path.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const KEEP = new Set(["preview"]); // never wiped

execSync("node scripts/build-site.mjs", { stdio: "inherit" });

for (const entry of readdirSync("dist")) {
  if (KEEP.has(entry)) continue;
  rmSync(`docs/${entry}`, { recursive: true, force: true });
  cpSync(`dist/${entry}`, `docs/${entry}`, { recursive: true });
}
mkdirSync("docs", { recursive: true });
writeFileSync("docs/.nojekyll", "");
console.log("docs/ updated from dist/ (docs/preview untouched)");

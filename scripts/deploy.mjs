// Deploy both paths from the current commit in one pass.
//   /metro-masr/       live root   -> docs/
//   /metro-masr/test/  staging     -> docs/test/
// Each deploy writes build.json (commit + builtAt + items fingerprint) so the two
// live paths can be proven to come from the same source, since Next bakes the
// base path into every asset and per-build font class names are random.
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const KEEP = new Set(["test", "preview"]); // never wiped when publishing the root

function sh(cmd, env = {}) {
  return execSync(cmd, { stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, ...env } });
}

function commit() {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

function itemsFingerprint() {
  try {
    const d = JSON.parse(readFileSync("public/wire/items.json", "utf8"));
    return { generatedAt: d.generatedAt ?? null, count: Array.isArray(d.items) ? d.items.length : null };
  } catch {
    return { generatedAt: null, count: null };
  }
}

function stamp(dir, basePath) {
  const body = {
    commit: commit(),
    builtAt: new Date().toISOString(),
    basePath,
    items: itemsFingerprint(),
  };
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/build.json`, JSON.stringify(body, null, 1) + "\n");
  return body;
}

function publish(outDir, dest, basePath) {
  const entries = readdirSync(outDir);
  for (const entry of entries) {
    if (dest === "docs" && KEEP.has(entry)) continue;
    rmSync(`${dest}/${entry}`, { recursive: true, force: true });
    cpSync(`${outDir}/${entry}`, `${dest}/${entry}`, { recursive: true });
  }
  writeFileSync(`${dest}/.nojekyll`, "");
  const s = stamp(dest, basePath);
  console.log(`published ${outDir} -> ${dest}  commit ${s.commit}  items ${s.items.count} @ ${s.items.generatedAt}`);
}

rmSync("out", { recursive: true, force: true });
sh("npx next build", { BASE_PATH: "/metro-masr" });
writeFileSync("out/.nojekyll", "");
publish("out", "docs", "/metro-masr");

rmSync("out", { recursive: true, force: true });
sh("npx next build", { BASE_PATH: "/metro-masr/test" });
writeFileSync("out/.nojekyll", "");
rmSync("docs/test", { recursive: true, force: true });
mkdirSync("docs/test", { recursive: true });
publish("out", "docs/test", "/metro-masr/test");

console.log("done");

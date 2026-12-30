// Build the deployable tree: the live root at dist/.
// The staging copy at dist/test/ was dropped on 2026-12-30 by the owner's
// decision: it doubled the artifact (1.15 GB, over Pages' 1 GB limit) and the
// build time, and nothing on the site linked to it.
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const DIST = "dist";

function sh(cmd, env = {}) {
  execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });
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

function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from)) {
    rmSync(`${to}/${entry}`, { recursive: true, force: true });
    cpSync(`${from}/${entry}`, `${to}/${entry}`, { recursive: true });
  }
}

function buildInto(basePath, dest) {
  rmSync("out", { recursive: true, force: true });
  sh("npx next build", { BASE_PATH: basePath });
  writeFileSync("out/.nojekyll", "");
  copyTree("out", dest);
  const body = {
    commit: commit(),
    builtAt: new Date().toISOString(),
    basePath,
    items: itemsFingerprint(),
  };
  writeFileSync(`${dest}/build.json`, JSON.stringify(body, null, 1) + "\n");
  console.log(`built ${basePath} -> ${dest}  commit ${body.commit}  items ${body.items.count} @ ${body.items.generatedAt}`);
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
buildInto("/metro-masr", DIST);
console.log("dist ready");

// Remove story pictures that no page can use any more.
//
// A story's page exists only while its id is in public/wire/items.json: the site
// is built from that file, so an id that is not there has no page, and a picture
// for it is served but linked from nowhere. The wire keeps a rolling window of
// stories; every picture ever taken used to stay in the repository for good,
// which is what pushed the Pages artifact to 1.15 GB.
//
// Owner's decision (2026-12-30): keep the pictures of the stories the site
// publishes now. Nothing on the site changes shape - a pruned picture belonged
// to a page that already returned 404.
//
// Safety: never touch a picture whose id is in items.json, whatever that item's
// state is, and do nothing at all when items.json looks truncated.
import { readFileSync, readdirSync, statSync, unlinkSync, existsSync } from "node:fs";
import { join, basename, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.env.MM_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(root, "public", "wire", "items.json");
const DIR = join(root, "public", "wire", "img");
const DRY = process.env.MM_PRUNE_DRY === "1";
// A file with fewer stories than this is a broken collect, not a real wire.
const MIN_KEEP = Number(process.env.MM_PRUNE_MIN_KEEP || 50);

const data = JSON.parse(readFileSync(FILE, "utf8"));
const items = Array.isArray(data.items) ? data.items : [];
const keep = new Set(items.map((i) => String(i.id || "")).filter(Boolean));

if (keep.size < MIN_KEEP) {
  console.log(JSON.stringify({ skipped: true, reason: `items.json holds only ${keep.size} ids`, dry: DRY }));
  process.exit(0);
}
if (!existsSync(DIR)) {
  console.log(JSON.stringify({ skipped: true, reason: "no image directory", dry: DRY }));
  process.exit(0);
}

let removed = 0;
let bytes = 0;
let kept = 0;
for (const name of readdirSync(DIR)) {
  const id = basename(name, extname(name));
  if (keep.has(id)) {
    kept += 1;
    continue;
  }
  const file = join(DIR, name);
  let size = 0;
  try {
    size = statSync(file).size;
  } catch {
    continue;
  }
  if (!DRY) {
    try {
      unlinkSync(file);
    } catch {
      continue;
    }
  }
  removed += 1;
  bytes += size;
}

console.log(
  JSON.stringify({ dry: DRY, removed, mb: Number((bytes / 1e6).toFixed(1)), keptFiles: kept, items: keep.size })
);

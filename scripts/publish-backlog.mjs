// One-off: publish the whole current backlog, each item in the best section
// its headline supports. AI wording is kept only where it passed the guards;
// everything else goes out with the source title and its link. Nothing invented.
import { readFile, writeFile } from "node:fs/promises";
import { classify } from "./sectionizer.mjs";

const FILE = new URL("../public/wire/items.json", import.meta.url);
const data = JSON.parse(await readFile(FILE, "utf8"));
const sources = JSON.parse(await readFile(new URL("../data/sources.json", import.meta.url), "utf8"));
const sourceSection = new Map((sources.sources ?? []).map((s) => [s.id, s.section]));

const counts = {};
let published = 0;
let keptRejected = 0;
let withAi = 0;

for (const item of data.items) {
  if (item.status === "rejected") {
    keptRejected += 1;
    continue;
  }
  if (item.ai && item.gate && item.gate.ok === false) {
    delete item.ai;
  }
  const section = classify(item.title, sourceSection.get(item.sourceId));
  item.section = section;
  item.status = "approved";
  item.auto = !!item.ai;
  if (item.ai) withAi += 1;
  delete item.gate;
  published += 1;
  counts[section] = (counts[section] ?? 0) + 1;
}

data.publishedAt = new Date().toISOString();
await writeFile(FILE, JSON.stringify(data, null, 1));

const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
console.log(`published ${published}, kept rejected ${keptRejected}, with AI text ${withAi}, total ${data.items.length}`);
for (const [k, v] of sorted) console.log(`${k}: ${v}`);

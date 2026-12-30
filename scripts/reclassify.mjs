// Re-run the section classifier over the items already stored, so a rule fix
// reaches the backlog without waiting for the collector to see each item again.
// Only the `section` field changes; titles, links, status and AI fields stay.
import { readFileSync, writeFileSync } from "node:fs";
import { classify } from "./sectionizer.mjs";

const FILE = new URL("../public/wire/items.json", import.meta.url);
const data = JSON.parse(readFileSync(FILE, "utf8"));

const before = {};
const after = {};
let changed = 0;

for (const item of data.items) {
  before[item.section] = (before[item.section] ?? 0) + 1;
  const next = classify(item.title, item.section);
  if (next !== item.section) {
    changed += 1;
    item.section = next;
  }
  after[item.section] = (after[item.section] ?? 0) + 1;
}

writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n");

console.log("changed:", changed);
console.log("before:", JSON.stringify(before));
console.log("after: ", JSON.stringify(after));

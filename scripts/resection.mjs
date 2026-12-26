import fs from "node:fs";
import { classifyStory } from "./sectionizer.mjs";
import fs2 from "node:fs";
const sources = JSON.parse(fs2.readFileSync("data/sources.json", "utf8")).sources;
const sourceSection = Object.fromEntries(sources.map((s) => [s.id, s.section]));

const file = "public/wire/items.json";
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const items = data.items || data;
const moves = {};
let moved = 0;
for (const it of items) {
  const before = it.section;
  const after = classifyStory({ title: it.title, summary: it.summary, body: it.body, fallback: sourceSection[it.sourceId] || before });
  if (after !== before) {
    moved++;
    const key = before + " -> " + after;
    moves[key] = (moves[key] || 0) + 1;
    it.section = after;
  }
}
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
const counts = {};
for (const it of items) counts[it.section] = (counts[it.section] || 0) + 1;
console.log(JSON.stringify({ total: items.length, moved, moves, counts }, null, 1));

// One story, one page. Two outlets can carry the same event and the writer can
// give both the same headline, so a reader sees the same line twice on the list.
// The collector's dedupe works on the outlets' own titles, which is too early: a
// collision can appear only after our writer rewords both stories. This runs on
// the live set every cycle and is idempotent.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "public", "wire", "items.json");
const data = JSON.parse(readFileSync(file, "utf8"));

function key(text) {
  return String(text || "")
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    // A developing story changes its numbers (3 dead, then 6): digits must not
    // keep two pages for the same event apart.
    .replace(/[0-9\u0660-\u0669]/g, "")
    .replace(/[^\u0621-\u064A ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const live = data.items.filter((it) => (it.rewrite?.paras || []).length);
const groups = new Map();
for (const it of live) {
  const k = key(it.rewrite?.headline || it.title);
  if (!k) continue;
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(it);
}

let removed = 0;
for (const [, items] of groups) {
  if (items.length < 2) continue;
  items.sort((a, b) => {
    const la = (a.rewrite.paras || []).join(" ").length;
    const lb = (b.rewrite.paras || []).join(" ").length;
    if (lb !== la) return lb - la;
    return String(b.publishedAt || "").localeCompare(String(a.publishedAt || ""));
  });
  for (const dup of items.slice(1)) {
    dup.status = "rejected";
    dup.rejectReason = "duplicate of a live story";
    delete dup.rewrite;
    delete dup.image;
    delete dup.imageCredit;
    delete dup.imagePrompt;
    removed += 1;
  }
}

writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
console.log(`dedupe-live: removed ${removed} duplicate page(s), ${live.length - removed} live stories`);

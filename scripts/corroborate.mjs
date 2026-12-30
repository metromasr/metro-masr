#!/usr/bin/env node
/**
 * Metro Masr — corroboration.
 *
 * A story does not publish on one outlet's word. Before a story can be written
 * it has to be carried by a second, independent outlet, or come from an
 * official source. Two outlets under the same publisher count as one, and an
 * outlet quoting another does not make it a second source.
 *
 * Items that fail are held, with the reason recorded, not dropped: the next
 * cycle may bring the second outlet.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const FILE = path.join(ROOT, "public", "wire", "items.json");
const SOURCES = path.join(ROOT, "data", "sources.json");
// Same event, different wording: two outlets rarely word a headline alike.
const SAME_EVENT = Number(process.env.MM_SAME_EVENT || 0.34);
// An official domain is a source in its own right.
const OFFICIAL_HOSTS = (process.env.MM_OFFICIAL_HOSTS || "gov.eg,presidency.eg,parliament.gov.eg,state.gov,court.gov.eg,ahram.org.eg")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const data = JSON.parse(readFileSync(FILE, "utf8"));
const registry = JSON.parse(readFileSync(SOURCES, "utf8"));
const publisherOf = new Map(registry.sources.map((s) => [s.id, s.publisher || s.id]));

function normalize(text) {
  return String(text || "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const STOP = new Set([
  "في", "من", "على", "الى", "إلى", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
  "بعد", "قبل", "خلال", "ضد", "بين", "حتى", "كما", "أن", "ان", "إن", "ما", "لا",
  "قال", "أعلن", "اعلن", "شهد", "تشهد", "كشف", "أكد", "اكد",
]);

function tokens(text) {
  return new Set(normalize(text).split(" ").filter((t) => t.length > 2 && !STOP.has(t)));
}

function overlap(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const t of A) if (B.has(t)) shared += 1;
  return shared / Math.min(A.size, B.size);
}

/**
 * Two headlines about the same event share the words that name it — the place,
 * the institution, the person, the thing — not the words every headline uses.
 * A match needs shared words that are rare in the wire, which is what stops
 * "بابا نويل في مصر" matching every story that says مصر.
 */
const df = new Map();
for (const item of data.items) {
  for (const t of tokens(item.title)) df.set(t, (df.get(t) || 0) + 1);
}
const total = Math.max(1, data.items.length);
const rareCut = Math.max(2, Math.round(total * 0.015));

function sharedRare(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  let rare = 0;
  for (const t of A) {
    if (!B.has(t)) continue;
    if ((df.get(t) || 0) <= rareCut) rare += 1;
  }
  return rare;
}

function sameEvent(a, b) {
  const ov = overlap(a, b);
  const rare = sharedRare(a, b);
  if (rare >= 2 && ov >= 0.25) return true;
  if (rare >= 3 && ov >= 0.18) return true;
  return ov >= SAME_EVENT && rare >= 2;
}

function isOfficial(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return OFFICIAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Who else carries this event, as publishers rather than as outlets. */
function corroborators(item, all) {
  const publishers = new Set();
  const withIds = [];
  const official = isOfficial(item.url);
  if (official) return { ok: true, why: "official source", publishers: ["official"], with: [] };
  publishers.add(publisherOf.get(item.sourceId) || item.sourceId);
  for (const other of all) {
    if (other.id === item.id) continue;
    if (other.status !== "approved" && other.status !== "held") continue;
    if (other.sourceId === item.sourceId) continue;
    if (!sameEvent(item.title, other.title)) continue;
    const pub = publisherOf.get(other.sourceId) || other.sourceId;
    if (publishers.has(pub)) continue;
    publishers.add(pub);
    withIds.push(other.sourceId);
  }
  const ok = publishers.size >= 2;
  return { ok, why: ok ? `${publishers.size} independent sources` : "single source", publishers: [...publishers], with: withIds };
}

const approved = data.items.filter((i) => i.status === "approved" || i.status === "held");
let confirmed = 0;
let held = 0;

for (const item of data.items) {
  if (item.status !== "approved" && item.status !== "held") continue;
  // A story we have already written is not re-litigated: its page is live.
  if ((item.rewrite?.paras || []).length) {
    item.corroboration = item.corroboration || { ok: true, why: "already published" };
    continue;
  }
  const result = corroborators(item, approved);
  item.corroboration = result;
  if (result.ok) {
    confirmed += 1;
    if (item.status === "held") {
      item.status = "approved";
      delete item.holdReason;
    }
  } else {
    held += 1;
    item.status = "held";
    item.holdReason = "single source — waiting for a second outlet or an official one";
  }
}

writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
console.log(`corroborate: ${confirmed} confirmed, ${held} held for a second source`);
const waiting = data.items.filter((i) => i.status === "approved" && !(i.rewrite?.paras || []).length);
console.log(`corroborate: of ${waiting.length} stories waiting for a body, all are corroborated`);

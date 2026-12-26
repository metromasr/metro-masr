#!/usr/bin/env node
/**
 * Metro Masr — headline collector.
 *
 * Reads data/sources.json, fetches each enabled feed, and writes
 * public/wire/items.json with headline + source + link + date ONLY.
 * No article body, no excerpt, no image is ever stored.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCES_FILE = path.join(ROOT, "data", "sources.json");
const OUT_DIR = path.join(ROOT, "public", "wire");
const ITEMS_FILE = path.join(OUT_DIR, "items.json");
const LOG_FILE = path.join(OUT_DIR, "log.json");
const PUBLIC_SOURCES = path.join(OUT_DIR, "sources.json");

const MAX_ITEMS = 300;
const MAX_AGE_DAYS = 14;
const MAX_PER_SOURCE = 40;
const TIMEOUT_MS = 15000;

const ENTITIES = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&#39;": "'",
  "&nbsp;": " ", "&ndash;": "–", "&mdash;": "—", "&hellip;": "…", "&rsquo;": "’", "&lsquo;": "‘",
  "&rdquo;": "”", "&ldquo;": "“",
};

function decodeEntities(input) {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&[a-z]+;|&#\d+;/gi, (m) => ENTITIES[m] ?? m);
}

function cleanText(raw) {
  if (!raw) return "";
  let text = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  text = text.replace(/<[^>]*>/g, " ");
  text = decodeEntities(text);
  return text.replace(/\s+/g, " ").trim();
}

function pickTag(block, tags) {
  for (const tag of tags) {
    const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i");
    const m = block.match(re);
    if (m) {
      const value = cleanText(m[1]);
      if (value) return value;
    }
  }
  return "";
}

function pickLink(block) {
  const inline = pickTag(block, ["link", "guid", "id"]);
  if (inline && /^https?:\/\//i.test(inline)) return inline;
  const attr = block.match(/<link[^>]*href="([^"]+)"/i) || block.match(/<link[^>]*href='([^']+)'/i);
  if (attr) return decodeEntities(attr[1]).trim();
  const guid = block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i);
  if (guid) {
    const value = cleanText(guid[1]);
    if (/^https?:\/\//i.test(value)) return value;
  }
  return "";
}

export function parseFeed(xml) {
  const blocks = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  return blocks
    .map((block) => ({
      title: pickTag(block, ["title"]),
      link: pickLink(block),
      date: pickTag(block, ["pubDate", "published", "updated", "dc:date", "date"]),
    }))
    .filter((item) => item.title && item.link);
}

export function canonicalUrl(raw) {
  try {
    const url = new URL(raw);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ref|source)/i.test(key)) url.searchParams.delete(key);
    }
    let out = url.toString();
    out = out.replace(/\/$/, "");
    return out;
  } catch {
    return "";
  }
}

export function normalizeTitle(title) {
  return title
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function tokens(title) {
  return new Set(normalizeTitle(title).split(" ").filter((t) => t.length > 1));
}

function similarity(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const t of A) if (B.has(t)) shared += 1;
  return shared / (A.size + B.size - shared);
}

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const now = Date.now();
  if (d.getTime() > now + 36 * 3600 * 1000) return null;
  return d.toISOString();
}

function idFor(url) {
  return createHash("sha1").update(url).digest("hex").slice(0, 16);
}

async function fetchFeed(source) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(source.feed, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": "MetroMasrBot/1.0 (+https://mito359.github.io/metro-masr/; headline aggregation)",
        accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
      },
    });
    if (!res.ok) return { ok: false, reason: `http ${res.status}` };
    const text = await res.text();
    if (!/<(rss|feed|rdf:RDF)/i.test(text.slice(0, 2000))) {
      return { ok: false, reason: "not a feed" };
    }
    const items = parseFeed(text);
    return { ok: true, items, bytes: text.length };
  } catch (err) {
    return { ok: false, reason: err.name === "AbortError" ? "timeout" : String(err.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function main() {
  const registry = JSON.parse(await readFile(SOURCES_FILE, "utf8"));
  const policy = registry.policy ?? { allowBody: false, allowExcerpt: false };
  if (policy.allowBody || policy.allowExcerpt) {
    throw new Error("Registry policy allows body/excerpt — refusing to run.");
  }

  const enabled = registry.sources.filter((s) => s.enabled !== false);
  const previous = await readJson(ITEMS_FILE, { items: [] });
  const seenUrls = new Set(previous.items.map((i) => i.url));
  const seenTitles = previous.items.map((i) => i.title);

  const nowIso = new Date().toISOString();
  const cutoff = Date.now() - MAX_AGE_DAYS * 24 * 3600 * 1000;

  const run = {
    startedAt: nowIso,
    sources: [],
    added: 0,
    duplicates: 0,
    rejected: 0,
  };

  const fresh = [];

  for (const source of enabled) {
    const result = await fetchFeed(source);
    const stat = { id: source.id, name: source.name, ok: result.ok, fetched: 0, kept: 0 };
    if (!result.ok) {
      stat.error = result.reason;
      run.sources.push(stat);
      continue;
    }
    stat.fetched = result.items.length;

    let keptForSource = 0;
    for (const raw of result.items) {
      if (keptForSource >= MAX_PER_SOURCE) break;
      const url = canonicalUrl(raw.link);
      if (!url || !/^https?:\/\//i.test(url)) {
        run.rejected += 1;
        continue;
      }
      const publishedAt = parseDate(raw.date);
      if (publishedAt && new Date(publishedAt).getTime() < cutoff) {
        run.rejected += 1;
        continue;
      }
      const title = raw.title.replace(/\s+/g, " ").trim();
      if (title.length < 12 || title.length > 240) {
        run.rejected += 1;
        continue;
      }
      if (seenUrls.has(url)) {
        run.duplicates += 1;
        continue;
      }
      const isNearDuplicate = seenTitles.some((t) => similarity(t, title) >= 0.8);
      if (isNearDuplicate) {
        run.duplicates += 1;
        continue;
      }

      let trust = source.trust ?? 60;
      if (publishedAt) trust += 5;
      if (publishedAt && Date.now() - new Date(publishedAt).getTime() < 24 * 3600 * 1000) trust += 5;
      trust = Math.max(0, Math.min(100, trust));

      const item = {
        id: idFor(url),
        title,
        url,
        sourceId: source.id,
        sourceName: source.name,
        section: source.section,
        language: source.language,
        publishedAt,
        discoveredAt: nowIso,
        trust,
        licenceStatus: source.licence?.status ?? "unknown",
      };

      seenUrls.add(url);
      seenTitles.push(title);
      fresh.push(item);
      keptForSource += 1;
    }
    stat.kept = keptForSource;
    run.added += keptForSource;
    run.sources.push(stat);
  }

  const merged = [...fresh, ...previous.items]
    .filter((item) => {
      const t = item.publishedAt ? new Date(item.publishedAt).getTime() : Date.now();
      return t >= cutoff;
    })
    .sort((a, b) => {
      const at = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const bt = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return bt - at;
    })
    .slice(0, MAX_ITEMS);

  const payload = {
    generatedAt: nowIso,
    policy: "headlines-only: title, source, link, date. No article text is stored.",
    count: merged.length,
    items: merged,
  };

  const log = await readJson(LOG_FILE, { runs: [] });
  log.runs = [
    { ...run, finishedAt: new Date().toISOString(), total: merged.length },
    ...(log.runs ?? []),
  ].slice(0, 20);
  log.lastRun = log.runs[0];

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(ITEMS_FILE, JSON.stringify(payload, null, 1));
  await writeFile(LOG_FILE, JSON.stringify(log, null, 1));
  await writeFile(
    PUBLIC_SOURCES,
    JSON.stringify(
      {
        updated: registry.updated,
        policy: registry.policy,
        sources: registry.sources.map((s) => ({
          id: s.id,
          name: s.name,
          homepage: s.homepage,
          termsUrl: s.termsUrl,
          language: s.language,
          section: s.section,
          trust: s.trust,
          licence: s.licence,
          enabled: s.enabled,
        })),
      },
      null,
      1
    )
  );

  console.log(
    `collect: ${run.added} new, ${run.duplicates} duplicates, ${run.rejected} rejected, ${merged.length} total`
  );
  for (const s of run.sources) {
    console.log(`  ${s.ok ? "ok  " : "FAIL"} ${s.name}: fetched ${s.fetched}, kept ${s.kept}${s.error ? ` (${s.error})` : ""}`);
  }
}

main().catch((err) => {
  console.error("collect failed:", err);
  process.exit(1);
});

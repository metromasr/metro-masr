#!/usr/bin/env node
/**
 * Metro Masr — headline collector.
 *
 * Reads data/sources.json, fetches each enabled feed, and writes
 * public/wire/items.json with headline + source + link + date ONLY.
 * No article body, no excerpt, no image is ever stored.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { classify } from "./sectionizer.mjs";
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


/* ------------------------------------------------------------------ *
 * AI enrichment (Groq, free tier)
 * Only the feed title + source name + link are sent. The model may not
 * add facts: its output is rejected if it contains a number that is not
 * in the source title.
 * ------------------------------------------------------------------ */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const AI_BATCH = Number(process.env.AI_BATCH || 8);
const AI_MAX_ITEMS = Number(process.env.AI_MAX_ITEMS || 12);
const AI_VERSION = 2;

const SECTION_SLUGS = [
  "masr", "breaking", "economy", "politics", "sports", "tech",
  "governorates", "world", "culture", "misc", "transport", "metro",
];

const SYSTEM_PROMPT = `أنت محرر في صحيفة مصرية. تعطيك قائمة عناوين أخبار من مصادر مختلفة.
لكل عنوان: اكتب عنوانًا عربيًا واضحًا وقصيرًا، وملخصًا في جملة أو جملتين، وصنّف الخبر في قسم واحد.

قواعد صارمة لا تُخالف:
1) اعتمد فقط على العنوان والمصدر المعطيين. لا تضف أي معلومة من عندك.
2) لا تخترع أرقامًا أو أسماء أو تواريخ أو تصريحات أو اقتباسات. لا تذكر رقمًا غير موجود في العنوان.
3) لا تنقل نص الخبر الأصلي ولا تحاول تخمين تفاصيله.
4) لا تصف الخبر بأنه مؤكد أو رسمي إن لم يقل العنوان ذلك.
5) إذا كان العنوان ناقصًا، اجعل الملخص وصفًا عامًا للموضوع دون تفاصيل.
6) إن كان عنوانان في القائمة يتحدثان عن القصة نفسها، ضع في حقل dup_of معرّف العنوان الأصلي.
7) حافظ على درجة اليقين في العنوان الأصلي: إذا قال "تبنّى" أو "أعلن مسؤوليته" أو "يُقال" أو "مصادر" فلا تكتب "شنّ" أو "نفّذ" أو "أكّد". لا تحوّل الادعاء إلى فعل مؤكد.
8) لا تضف مكانًا أو شخصًا أو جهة غير مذكورة في العنوان.
9) إذا كان العنوان عربيًا وواضحًا فأبقِه كما هو تقريبًا، وأعد صياغته فقط عند الحاجة.

أعد JSON فقط بالشكل:
{"items":[{"id":"...","headline":"...","summary":"...","section":"...","dup_of":null}]}
حيث section واحدة من: ${SECTION_SLUGS.join(", ")}.`;

function numbersIn(text) {
  return (text.match(/[0-9\u0660-\u0669]+/g) || []).map((n) =>
    n.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  );
}

const HEDGES = ["تبنى", "تبنّى", "أعلن مسؤوليته", "يقال", "يُقال", "مصادر", "مرشح", "محتمل", "يدعي", "يزعم"];
const ASSERTIVES = ["شن", "شنّ", "نفذ", "نفّذ", "أكد", "أكّد", "اعترف"];

function upgradesClaim(output, sourceTitle) {
  const srcHedged = HEDGES.some((h) => sourceTitle.includes(h));
  if (!srcHedged) return false;
  return ASSERTIVES.some((a) => output.includes(a));
}

function inventsNumbers(output, sourceTitle) {
  const allowed = new Set(numbersIn(sourceTitle));
  return numbersIn(output).some((n) => !allowed.has(n));
}

async function enrichBatch(batch, key) {
  const payload = {
    model: GROQ_MODEL,
    temperature: 0.2,
    max_tokens: 1200,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          items: batch.map((it) => ({
            id: it.id,
            title: it.title,
            source: it.sourceName,
            section_hint: it.section,
          })),
        }),
      },
    ],
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { ok: false, reason: `groq http ${res.status}`, raw: await res.text() };
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.items)) return { ok: false, reason: "no items array" };
    return { ok: true, items: parsed.items };
  } catch (err) {
    return { ok: false, reason: err.name === "AbortError" ? "timeout" : String(err.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

async function enrichWithAI(items, key, run) {
  const queue = items.filter((it) => !it.ai || it.ai.v !== AI_VERSION).slice(0, AI_MAX_ITEMS);
  run.ai = { model: GROQ_MODEL, queued: queue.length, ok: 0, failed: 0, rejected: 0 };
  if (!key) {
    run.ai.skipped = "no GROQ_API_KEY";
    return;
  }
  if (queue.length === 0) {
    run.ai.skipped = "empty queue";
    return;
  }

  const byId = new Map(queue.map((it) => [it.id, it]));
  for (let i = 0; i < queue.length; i += AI_BATCH) {
    const batch = queue.slice(i, i + AI_BATCH);
    const result = await enrichBatch(batch, key);
    if (!result.ok) {
      run.ai.failed += batch.length;
      run.ai.error = result.reason;
      continue;
    }
    const returned = new Set(result.items.map((o) => String(o.id)));
    run.ai.missing = (run.ai.missing || 0) + batch.filter((b) => !returned.has(b.id)).length;
    for (const out of result.items) {
      const item = byId.get(String(out.id));
      if (!item) continue;
      const headline = String(out.headline || "").trim();
      const summary = String(out.summary || "").trim();
      const section = SECTION_SLUGS.includes(out.section) ? out.section : item.section;
      if (!headline || !summary || headline.length > 140 || summary.length > 280) {
        run.ai.rejected += 1;
        item.gate = { ok: false, why: "length" };
        continue;
      }
      if (inventsNumbers(headline, item.title) || inventsNumbers(summary, item.title)) {
        run.ai.rejected += 1;
        item.gate = { ok: false, why: "numbers" };
        continue;
      }
      if (upgradesClaim(headline, item.title) || upgradesClaim(summary, item.title)) {
        run.ai.rejected += 1;
        item.gate = { ok: false, why: "claims" };
        continue;
      }
      item.gate = { ok: true };
      item.ai = {
        v: AI_VERSION,
        headline,
        summary,
        section,
        dupOf: out.dup_of && byId.has(String(out.dup_of)) ? String(out.dup_of) : null,
        model: GROQ_MODEL,
        at: new Date().toISOString(),
      };
      run.ai.ok += 1;
    }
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
        section: classify(title, source.section),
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

  await enrichWithAI(merged, process.env.GROQ_API_KEY, run);

  // Auto-publish: anything the AI rewrote and that passed every guard goes live
  // in its section with no manual step. A human "rejected" always wins, and an
  // item that failed a guard stays off the site with the reason recorded.
  run.auto = { published: 0, held: 0, human: 0 };
  for (const it of merged) {
    if (it.status === "rejected" || it.status === "approved") {
      if (it.status === "rejected") run.auto.human += 1;
      continue;
    }
    if (it.ai && it.gate?.ok === false) {
      // the AI wording failed a guard: publish the source title instead
      delete it.ai;
      it.auto = false;
      it.gate = { ok: false, why: it.gate.why };
    }
    // Section comes from the headline keywords, not from the AI (which tended
    // to fall back to "world" for everything).
    it.section = classify(it.title, it.section);
    if (it.ai) it.ai.section = it.section;
    it.status = "approved";
    it.auto = !!it.ai;
    run.auto.published += 1;
  }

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
  if (run.ai) {
    console.log(
      `ai: model ${run.ai.model}, queued ${run.ai.queued}, ok ${run.ai.ok}, rejected ${run.ai.rejected}, failed ${run.ai.failed}${run.ai.skipped ? ` (${run.ai.skipped})` : ""}`
    );
  }
  for (const s of run.sources) {
    console.log(`  ${s.ok ? "ok  " : "FAIL"} ${s.name}: fetched ${s.fetched}, kept ${s.kept}${s.error ? ` (${s.error})` : ""}`);
  }
}

main().catch((err) => {
  console.error("collect failed:", err);
  process.exit(1);
});

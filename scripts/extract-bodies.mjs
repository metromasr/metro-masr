// Extract the source article's own text, paragraph by paragraph, so the story
// page can publish it in full with the outlet named and linked. No rewriting.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = process.env.MM_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(root, "public", "wire", "items.json");
const BUDGET = Number(process.env.BUDGET_MS || 100000);
const started = Date.now();
const UA = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "ar,en;q=0.8",
};

const data = JSON.parse(readFileSync(FILE, "utf8"));

const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));

const strip = (html) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const NOISE =
  /(اشترك|تابعنا|اقرأ أيضا|اقرأ أيضاً|اقرأ المزيد|شارك|تعليقات|cookie|الكوكيز|جميع الحقوق|حقوق النشر|إعلان|للإعلان|تحميل التطبيق|النشرة البريدية|©|وقت القراءة|المزيد من التفاصيل|الملخص|حفظ|رابط|متابعة|تتابع|1x|\d+:\d{2}|فيديو|شاهد|تصوير:)/i;

const looksLikeProse = (p, title) => {
  if (p.length < 70) return false;
  if (NOISE.test(p)) return false;
  if (title && (p.includes(title) || title.includes(p))) return false;
  return /[.!؟:؛]/.test(p) || p.length > 140;
};

function fromJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    try {
      const parsed = JSON.parse(b[1].trim());
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const node of list) {
        const body = node?.articleBody;
        if (typeof body === "string" && body.trim().length > 200) {
          return body
            .split(/\n{2,}|(?<=[.!؟])\s{2,}/)
            .map((p) => p.replace(/\s+/g, " ").trim())
            .filter((p) => p.length > 40);
        }
      }
    } catch {}
  }
  return null;
}

function fromParagraphs(html, title, strict = true) {
  let scope = html;
  const article = html.match(/<article[\s\S]*?<\/article>/i);
  if (article) scope = article[0];
  else {
    const main = html.match(/<main[\s\S]*?<\/main>/i);
    if (main) scope = main[0];
  }
  const paras = [...scope.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => strip(m[1]));
  const seen = new Set();
  return paras.filter((p) => {
    if (seen.has(p)) return false;
    if (strict ? !looksLikeProse(p, title) : p.length < 60 || NOISE.test(p)) return false;
    seen.add(p);
    return true;
  });
}

const items = data.items
  .filter((i) => i.url && !(Array.isArray(i.body) && i.body.length))
  // A published story has had its source text deleted, so it looks bodyless
  // here. Fetching it again every cycle wasted requests (and helped get us
  // challenged); a live page needs no body.
  .filter((i) => !((i.rewrite?.paras || []).length))
  .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));

let ok = 0;
let skipped = 0;
const skippedHosts = {};
for (const item of items) {
  if (Date.now() - started > BUDGET) break;
  try {
    const res = await fetch(item.url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`http ${res.status}`);
    const html = await res.text();
    if (html.length < 800) throw new Error("short page");
    let body = fromJsonLd(html);
    if (!body || body.length < 3) body = fromParagraphs(html, item.title || "", true);
    if (!body || body.length < 2) body = fromParagraphs(html, item.title || "", false);
    if (!body || body.length < 2) throw new Error("no body");
    item.body = body.slice(0, 40);
    item.bodyFrom = item.sourceName || "";
    ok += 1;
    writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
    console.log("ok", item.id.slice(0, 8), body.length, "paras");
  } catch (e) {
    skipped += 1;
    const host = (() => {
      try { return new URL(item.url).hostname; } catch { return "?"; }
    })();
    skippedHosts[host] = (skippedHosts[host] || 0) + 1;
    console.log("skip", item.id.slice(0, 8), host, String(e).slice(0, 40));
  }
}
writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
console.log(
  JSON.stringify({
    landed: ok,
    skipped,
    withBody: data.items.filter((i) => Array.isArray(i.body) && i.body.length).length,
    skippedHosts,
  })
);

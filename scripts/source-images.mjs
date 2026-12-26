// Take each story's picture from the article itself (og:image / twitter:image,
// or the article's own lead image). No generated pictures at all: a story with
// no usable source image stays without one.
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = process.env.MM_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(root, "public", "wire", "items.json");
const DIR = join(root, "public", "wire", "img") + "/";
mkdirSync(DIR, { recursive: true });
const BUDGET = Number(process.env.BUDGET_MS || 100000);
const started = Date.now();
const UA = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  "Accept-Language": "ar,en;q=0.8",
};

const data = JSON.parse(readFileSync(FILE, "utf8"));

function decode(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function fetchText(url, timeout = 20000) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout), redirect: "follow" });
  if (!res.ok) throw new Error(`http ${res.status}`);
  return await res.text();
}

function pickImage(html, pageUrl) {
  const meta = (names) => {
    for (const name of names) {
      const re = new RegExp(
        `<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']+)["']`,
        "i"
      );
      const m = html.match(re);
      if (m) return decode(m[1]);
      const re2 = new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${name}["']`,
        "i"
      );
      const m2 = html.match(re2);
      if (m2) return decode(m2[1]);
    }
    return null;
  };
  const candidates = [
    meta(["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]),
  ].filter(Boolean);
  if (!candidates.length) {
    // the article's own lead picture, skipping icons and tracking pixels
    const imgs = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => decode(m[1]));
    const big = imgs.find(
      (src) =>
        !/logo|icon|sprite|avatar|pixel|1x1|\.svg(\?|$)/i.test(src) &&
        /\.(jpe?g|png|webp)(\?|$)/i.test(src)
    );
    if (big) candidates.push(big);
  }
  for (const raw of candidates) {
    try {
      return new URL(raw, pageUrl).toString();
    } catch {
      continue;
    }
  }
  return null;
}

async function searchOtherOutlets(headline, excludeHost) {
  const q = encodeURIComponent(`${headline} ${excludeHost}`);
  try {
    const html = await fetchText(`https://html.duckduckgo.com/html/?q=${q}`, 15000);
    const links = [...html.matchAll(/uddg=([^&"]+)/g)]
      .map((m) => decodeURIComponent(m[1]))
      .filter((u) => u.startsWith("http") && !u.includes(excludeHost));
    return links.slice(0, 4);
  } catch {
    return [];
  }
}

async function saveImage(url, id) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`img http ${res.status}`);
  const type = res.headers.get("content-type") || "";
  if (!type.startsWith("image/")) throw new Error("not an image");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 4000) throw new Error("too small");
  const raw = `${DIR}${id}.raw`;
  writeFileSync(raw, buf);
  const out = `${DIR}${id}.jpg`;
  try {
    execFileSync("magick", [
      raw,
      "-resize",
      "1000x1000>",
      "-strip",
      "-quality",
      "82",
      "-interlace",
      "Plane",
      out,
    ]);
  } catch {
    writeFileSync(out, buf);
  }
  try { unlinkSync(raw); } catch {}
  return existsSync(out);
}

const items = data.items
  .filter((i) => i.url)
  .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));

let real = 0;
let none = 0;
for (const item of items) {
  if (Date.now() - started > BUDGET) break;
  if (item.imageFrom && existsSync(`${DIR}${item.id}.jpg`)) continue;
  let done = false;
  try {
    const html = await fetchText(item.url);
    let img = pickImage(html, item.url);
    let from = item.sourceName || "";
    if (!img) {
      const host = new URL(item.url).hostname;
      const others = await searchOtherOutlets(item.title || item.headline || "", host);
      for (const page of others) {
        try {
          const h = await fetchText(page, 15000);
          const found = pickImage(h, page);
          if (found) {
            img = found;
            from = new URL(page).hostname.replace(/^www\./, "");
            break;
          }
        } catch {}
      }
    }
    if (img && (await saveImage(img, item.id))) {
      item.image = `/wire/img/${item.id}.jpg`;
      item.imageCredit = from ? `صورة: ${from}` : "";
      item.imageFrom = from || "source";
      delete item.imagePrompt;
      done = true;
      real += 1;
      writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
      console.log("ok", item.id.slice(0, 8), from);
    }
  } catch (e) {
    console.log("fail", item.id.slice(0, 8), String(e).slice(0, 40));
  }
  if (!done) {
    delete item.image;
    delete item.imageCredit;
    delete item.imagePrompt;
    none += 1;
  }
}
writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
console.log(JSON.stringify({ real, none, withImage: data.items.filter((i) => i.image).length }));

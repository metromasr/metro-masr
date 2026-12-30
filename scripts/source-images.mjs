// Take each story's picture from the article itself (og:image / twitter:image,
// or the article's own lead image). No generated pictures at all: a story with
// no usable source image stays without one.
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, statSync } from "node:fs";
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

// No picture on the site may weigh more than this: the owner's cap of 2 MB
// (2026-12-30). A source image bigger than that is re-encoded smaller, and if it
// still will not fit the story goes without a picture rather than with a heavy one.
const MAX_IMAGE_BYTES = Number(process.env.IMAGE_MAX_BYTES || 2 * 1024 * 1024);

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
  const encode = (size, quality) =>
    execFileSync("magick", [
      raw,
      "-resize",
      size,
      "-strip",
      "-quality",
      String(quality),
      "-interlace",
      "Plane",
      out,
    ]);
  try {
    encode("1000x1000>", 82);
    // Still over the cap: shrink and re-encode before giving up on the picture.
    if (existsSync(out) && statSync(out).size > MAX_IMAGE_BYTES) encode("800x800>", 70);
    if (existsSync(out) && statSync(out).size > MAX_IMAGE_BYTES) encode("640x640>", 62);
  } catch {
    writeFileSync(out, buf);
  }
  try { unlinkSync(raw); } catch {}
  if (!existsSync(out)) return false;
  if (statSync(out).size > MAX_IMAGE_BYTES) {
    try { unlinkSync(out); } catch {}
    console.log("skip", id.slice(0, 8), "over the 2 MB cap");
    return false;
  }
  return true;
}

const items = data.items
  .filter((i) => i.url)
  .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));

let real = 0;
let none = 0;
for (const item of items) {
  if (Date.now() - started > BUDGET) break;
  // Only a story the site is publishing gets a picture. A story without a
  // written body has no page, so its picture would be a file nothing serves -
  // that is what filled the image folder with 9,167 files for 700 stories
  // (owner's decision, 2026-12-30).
  const published = Array.isArray(item.rewrite && item.rewrite.paras) && item.rewrite.paras.length > 0;
  if (!published) continue;
  if (item.imageFrom && existsSync(`${DIR}${item.id}.jpg`)) continue;
  let done = false;
  try {
    const html = await fetchText(item.url);
    let img = pickImage(html, item.url);
    let from = item.sourceName || "";
    // No borrowed pictures: a photo is taken only from the story's own page.
    // If that page has none, the story goes without, and verify-images.mjs has
    // the last word on whether the picture really belongs to this story.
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

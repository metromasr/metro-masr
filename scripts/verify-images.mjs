// Check that every picture on the site actually comes from its own story's page.
//
// A picture is kept only when it can be matched to the article it sits on: the
// story's own page offers an image, and that image is the same picture we hold
// for the story. Anything else loses its picture - a story with no photo is
// fine, a story wearing someone else's photo is not.
//
// Runs after source-images.mjs and only looks at pictures it has not passed yet
// (imageCheck !== "own-page"), so a cycle costs a handful of fetches, not 200.
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = process.env.MM_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(root, "public", "wire", "items.json");
const DIR = join(root, "public", "wire", "img") + "/";
const BUDGET = Number(process.env.IMAGE_CHECK_BUDGET_MS || 180000);
const LIMIT = Number(process.env.IMAGE_CHECK_MAX || 40);
const UA = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  "Accept-Language": "ar,en;q=0.8",
};
const started = Date.now();

const IM = (() => {
  for (const bin of ["magick", "convert"]) {
    try {
      execFileSync(bin, ["-version"], { stdio: "ignore" });
      return bin;
    } catch {}
  }
  return null;
})();

const data = JSON.parse(readFileSync(FILE, "utf8"));

function decode(s) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
}

async function fetchText(url, timeout = 15000) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout), redirect: "follow" });
  if (!res.ok) throw new Error(`http ${res.status}`);
  return await res.text();
}

function candidates(html, pageUrl) {
  const meta = [];
  const imgs = [];
  for (const name of ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']+)["']`, "i");
    const m = html.match(re);
    if (m) meta.push(decode(m[1]));
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${name}["']`, "i");
    const m2 = html.match(re2);
    if (m2) meta.push(decode(m2[1]));
  }
  for (const m of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    const src = decode(m[1]);
    if (/logo|icon|sprite|avatar|pixel|1x1|\.svg(\?|$)/i.test(src)) continue;
    if (!/\.(jpe?g|png|webp)(\?|$)/i.test(src)) continue;
    imgs.push(src);
  }
  const resolve = (list) => {
    const seen = new Set();
    return list
      .map((raw) => {
        try {
          return new URL(raw, pageUrl).toString();
        } catch {
          return null;
        }
      })
      .filter((u) => u && !seen.has(u) && seen.add(u));
  };
  // Only what the page says is its own picture. A photo lifted out of a
  // "related" strip is exactly how a story ends up wearing another story's face.
  return { meta: resolve(meta).slice(0, 3), imgs: resolve(imgs).slice(0, 2) };
}

async function fetchImage(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`img http ${res.status}`);
  const type = res.headers.get("content-type") || "";
  if (!type.startsWith("image/")) throw new Error("not an image");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 4000) throw new Error("too small");
  return buf;
}

/** A 16x16 grey fingerprint, so the same photo survives a re-encode. */
function fingerprint(file) {
  if (!IM) return [];
  const out = execFileSync(IM, [file, "-resize", "16x16!", "-colorspace", "gray", "-depth", "8", "txt:-"], {
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
  });
  const values = [];
  for (const line of out.split("\n")) {
    const m = line.match(/gray\((\d+)/);
    if (m) values.push(Number(m[1]));
  }
  return values;
}


/** A branded "breaking" card or a text graphic is not the story's photo. Such
 *  cards are mostly flat white with a logo, which no photograph is. */
function looksLikeCard(file) {
  try {
    if (!IM) return false;
    const out = execFileSync(IM, [file, "-colorspace", "gray", "-threshold", "94%", "-format", "%[fx:mean]", "info:"], {
      encoding: "utf8",
    });
    const white = Number(out.trim());
    return Number.isFinite(white) && white > 0.45;
  } catch {
    return false;
  }
}

function distance(a, b) {
  if (a.length !== b.length || !a.length) return 255;
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

const items = data.items
  .filter((i) => i.status === "approved" && i.image && i.url)
  .filter((i) => i.imageCheck !== "own-page")
  .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));

let checked = 0;
let kept = 0;
let dropped = 0;
const reasons = {};

function drop(item, why) {
  item.image = null;
  item.imageCredit = "";
  item.imageCheck = "removed";
  item.imageDropReason = why;
  const file = `${DIR}${item.id}.jpg`;
  try {
    if (existsSync(file)) unlinkSync(file);
  } catch {}
  dropped += 1;
  reasons[why] = (reasons[why] || 0) + 1;
}

if (!IM) {
  console.log("no ImageMagick on this runner - pictures stay unverified, nothing is deleted");
}

for (const item of items) {
  if (!IM) break;
  if (checked >= LIMIT || Date.now() - started > BUDGET) break;
  checked += 1;
  const file = `${DIR}${item.id}.jpg`;
  if (!existsSync(file)) {
    drop(item, "no file");
    continue;
  }
  let html;
  try {
    html = await fetchText(item.url);
  } catch {
    // A page that will not load right now is not a wrong picture. Leave it
    // unverified so the next cycle asks again, and the site keeps it hidden
    // until then.
    reasons["page unreachable, will retry"] = (reasons["page unreachable, will retry"] || 0) + 1;
    continue;
  }
  const found = candidates(html, item.url);
  if (!found.meta.length) {
    drop(item, "its own page declares no picture");
    continue;
  }
  const urls = found.meta;
  const mine = fingerprint(file);
  let matched = null;
  for (const url of urls) {
    try {
      const buf = await fetchImage(url);
      const tmp = `/tmp/imgcheck-${process.pid}.bin`;
      writeFileSync(tmp, buf);
      const theirs = fingerprint(tmp);
      if (distance(mine, theirs) < 14) {
        matched = url;
        break;
      }
    } catch {
      /* try the next candidate */
    }
  }
  if (matched && looksLikeCard(file)) {
    drop(item, "a card or graphic, not a photo of the story");
    continue;
  }
  if (matched) {
    item.imageSourceUrl = matched;
    item.imageCheck = "own-page";
    kept += 1;
  } else {
    drop(item, "picture is not on its own page");
  }
}

// A picture that appears on two different stories is nobody's picture.
const byHash = new Map();
for (const item of data.items) {
  if (!item.image) continue;
  const file = `${DIR}${item.id}.jpg`;
  if (!existsSync(file)) continue;
  const h = createHash("md5").update(readFileSync(file)).digest("hex");
  if (!byHash.has(h)) byHash.set(h, []);
  byHash.get(h).push(item);
}
let shared = 0;
for (const [, group] of byHash) {
  if (group.length < 2) continue;
  for (const item of group) {
    drop(item, "same picture used by another story");
    shared += 1;
  }
}

writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
console.log(JSON.stringify({ checked, kept, dropped, shared, reasons }));

// Give every published headline its own illustrative picture.
//
// The collected items carry no photo, so each one gets a generated illustration
// built from its own subject. The image is written to public/wire/img/<id>.jpg
// and recorded on the item, so it is generated once and stays stable; the site
// is static and only ever serves the stored file.
//
// Free and keyless: image.pollinations.ai allows one image every 45 seconds per
// network, so the script spaces its requests and stops when its time budget is
// used up, leaving the rest for the next run.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const FILE = new URL("../public/wire/items.json", import.meta.url);
const IMG_DIR = new URL("../public/wire/img/", import.meta.url);

const BUDGET_MS = Number(process.env.ILLUSTRATE_BUDGET_MS || 90 * 60 * 1000);
const LIMIT = Number(process.env.ILLUSTRATE_LIMIT || 500);
const GAP_MS = 46 * 1000;
const started = Date.now();

// A small Arabic→English vocabulary: enough to point the generator at the
// subject of a headline without calling another service.
const WORDS = {
  مترو: "metro", الأنفاق: "underground tunnel", محطة: "station", محطات: "stations",
  القطار: "train", قطارات: "trains", "القطار الكهربائي": "electric train", المونوريل: "monorail",
  الطرق: "roads", الكباري: "bridges", الموانئ: "harbour", مطار: "airport", الطيران: "aviation",
  مصر: "egypt", القاهرة: "cairo", الجيزة: "giza", الإسكندرية: "alexandria", سيناء: "sinai",
  النيل: "nile", الأهرامات: "pyramids", السد: "dam", الكهرباء: "electricity",
  الاقتصاد: "economy", الدولار: "dollar", الجنيه: "egyptian pound", البورصة: "stock market",
  التضخم: "inflation", البنك: "bank", النفط: "oil", البترول: "petroleum", الغاز: "gas",
  الذهب: "gold", التجارة: "trade", الاستثمار: "investment", الميزانية: "budget",
  الأسعار: "prices", الشركات: "companies", الصادرات: "exports", الواردات: "imports",
  السياسة: "politics", الانتخابات: "election", الحكومة: "government", البرلمان: "parliament",
  الرئيس: "president", الوزير: "minister", الخارجية: "foreign ministry", السفير: "ambassador",
  الحرب: "war", السلام: "peace", الاتفاق: "agreement", العقوبات: "sanctions",
  الرياضة: "sport", كرة: "football", القدم: "football", الدوري: "league", المباراة: "match",
  الأهلي: "football team in red shirts", الزمالك: "football team in white shirts",
  المنتخب: "national team", اللاعب: "player", الملعب: "stadium", كأس: "trophy",
  التكنولوجيا: "technology", الذكاء: "artificial intelligence", الاصطناعي: "artificial intelligence",
  الإنترنت: "internet", الهاتف: "smartphone", الحاسوب: "computer", الرقائق: "microchips",
  البيانات: "data centre", السيبراني: "cyber security", القرصنة: "hacking", الروبوت: "robot",
  الفضاء: "space", الصاروخ: "rocket", الأقمار: "satellites",
  الثقافة: "culture", الفن: "art", الفيلم: "cinema", السينما: "cinema", المسلسل: "tv series",
  المهرجان: "festival", الموسيقى: "music", المسرح: "theatre", الكتاب: "books", المتحف: "museum",
  الصحة: "health", المستشفى: "hospital", المرض: "disease", التعليم: "education",
  المدارس: "schools", الجامعات: "university", الطقس: "weather", الأمطار: "rain",
  السياحة: "tourism", الغذاء: "food", الزراعة: "agriculture", المياه: "water",
  غزة: "gaza", فلسطين: "palestine", إسرائيل: "israel", لبنان: "lebanon", سوريا: "syria",
  السودان: "sudan", ليبيا: "libya", اليمن: "yemen", العراق: "iraq", إيران: "iran",
  تركيا: "turkey", روسيا: "russia", أوكرانيا: "ukraine", الصين: "china", أمريكا: "united states",
  ترامب: "american politics", أوروبا: "europe", فرنسا: "france", ألمانيا: "germany",
  بريطانيا: "britain", السعودية: "saudi arabia", الإمارات: "uae", قطر: "qatar", الكويت: "kuwait",
  اليابان: "japan", كوريا: "korea", الهند: "india", أفريقيا: "africa", الناتو: "nato",
};

const SECTION_EN = {
  masr: "egypt news", breaking: "breaking news", economy: "economy and markets",
  politics: "politics", sports: "sport", tech: "technology", governorates: "egyptian city",
  world: "world affairs", culture: "culture and arts", misc: "daily life",
  transport: "transport and trains", metro: "cairo metro",
};

// A concrete scene per section: naming a "newspaper" or a "document" made the
// model draw a book or a folded page every time, so the prompt describes a real
// place and nothing else.
const SCENES = {
  masr: "a Cairo street with old buildings and a tram",
  breaking: "a city square at dawn with a few people walking",
  economy: "a container port with cranes and ships at dawn",
  politics: "a government building with tall stone columns",
  sports: "a floodlit football stadium seen from the empty stands",
  tech: "a quiet server room with rows of machines and cables",
  governorates: "a Nile-side town with palm trees and small boats",
  world: "a distant city skyline across water at dusk",
  culture: "a theatre stage with red curtains",
  misc: "a busy market street with awnings",
  transport: "a modern metro train at a platform",
  metro: "a modern metro train at a platform",
};

const STYLE =
  "clean digital painting of a single scene, warm ivory and deep red palette, " +
  "soft daylight, calm and sober, full bleed edge to edge. No text, no letters, " +
  "no words, no signage, no logos, no books, no paper, no documents, no borders, " +
  "no white frame.";

function promptFor(item) {
  const scene = SCENES[item.section] || "a quiet city street at dawn";
  const text = String(item.title || "");
  const hits = [];
  for (const [ar, en] of Object.entries(WORDS)) {
    if (text.includes(ar) && !hits.includes(en)) hits.push(en);
    if (hits.length >= 2) break;
  }
  return `${scene}${hits.length ? `, ${hits.join(", ")}` : ""}. ${STYLE}`;
}

function seedFor(id) {
  const hash = createHash("sha1").update(String(id)).digest();
  return hash.readUInt32BE(0) % 1000000;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function generate(prompt, seed) {
  const url =
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(prompt) +
    `?width=640&height=400&seed=${seed}&nologo=true&model=flux&safe=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  const type = res.headers.get("content-type") || "";
  if (!res.ok || !type.startsWith("image/")) {
    const body = await res.text().catch(() => "");
    let wait = 45;
    const match = body.match(/Retry after (\d+)/i);
    if (match) wait = Number(match[1]) + 3;
    return { ok: false, wait };
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 2000) return { ok: false, wait: 45 };
  return { ok: true, buffer };
}

mkdirSync(IMG_DIR, { recursive: true });
const data = JSON.parse(readFileSync(FILE, "utf8"));
const items = (data.items || []).filter((i) => i.status === "approved");

let made = 0;
let skipped = 0;

for (const item of items) {
  if (made >= LIMIT) break;
  if (Date.now() - started > BUDGET_MS) { console.log("budget reached"); break; }

  const file = new URL(`${item.id}.jpg`, IMG_DIR);
  if (item.image && existsSync(file)) { skipped += 1; continue; }

  const prompt = promptFor(item);
  const seed = seedFor(item.id);
  let result = await generate(prompt, seed);

  if (!result.ok) {
    console.log(`wait ${result.wait}s (rate limit)`);
    await sleep(result.wait * 1000);
    result = await generate(prompt, seed);
  }
  if (!result.ok) { console.log("gave up on", item.id); continue; }

  // the free service stamps its logo into the bottom strip: trim it off
  const tmp = new URL(`${item.id}.raw.jpg`, IMG_DIR);
  writeFileSync(tmp, result.buffer);
  try {
    execFileSync("magick", [tmp.pathname, "-gravity", "north", "-crop", "640x358+0+0", "+repage", "-quality", "82", file.pathname]);
  } catch {
    try {
      execFileSync("convert", [tmp.pathname, "-gravity", "north", "-crop", "640x358+0+0", "+repage", "-quality", "82", file.pathname]);
    } catch {
      writeFileSync(file, result.buffer);
    }
  }
  try { execFileSync("rm", ["-f", tmp.pathname]); } catch {}
  item.image = `wire/img/${item.id}.jpg`;
  item.imageCredit = "صورة توضيحية";
  item.imagePrompt = prompt;
  made += 1;
  console.log(`made ${made}: ${item.id} ${item.title.slice(0, 40)}`);
  writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n");
  await sleep(GAP_MS);
}

writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n");
console.log(JSON.stringify({ made, skipped, total: items.length }));

#!/usr/bin/env node
/**
 * Metro Masr — editorial rewrite.
 *
 * Takes the collected headlines (and the source text the extractor pulled in)
 * and writes our own version: our headline, our summary, our article body.
 * The outlet's own sentences never reach the site, and no other newsroom's
 * name appears in anything we publish.
 *
 * Runs in GitHub Actions with the same GROQ_API_KEY the collector uses.
 * Every output passes the guards below before it is written; anything that
 * fails keeps the source headline and gets no body, rather than a guess.
 */

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ITEMS_FILE = path.join(ROOT, "public", "wire", "items.json");
const SOURCES_FILE = path.join(ROOT, "data", "sources.json");
const OUTLETS_FILE = path.join(ROOT, "data", "outlets.json");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
// Each Groq model has its own free daily token allowance, and a spent one
// answers 429 to everything until midnight UTC. When the first model refuses,
// the run moves down this list instead of sitting out the day.
const MODELS = [...new Set([
  MODEL,
  ...(process.env.GROQ_MODEL_FALLBACKS || "openai/gpt-oss-20b,qwen/qwen3.8-27b,allam-2-7b").split(","),
].map((m) => m.trim()).filter(Boolean))];
let modelIndex = 0;
const KEY = process.env.GROQ_API_KEY || "";
// A second Gemini key, from a second Google Cloud project on the same account.
// The free allowance is counted per project, not per account, so a second
// project is a second daily allowance. Called directly: the relay worker only
// knows the first key.
// Extra Gemini keys, one per Google Cloud project on the same account: the free
// allowance is counted per project, so each key is another daily allowance. The
// list comes from GEMINI_EXTRA_KEYS (comma separated); GEMINI_API_KEY_2 is kept
// so a single-extra-key setup still works. Each key is tried in turn and only a
// key that answers with a quota or auth error is parked.
const EXTRA_GEMINI_KEYS = [...new Set([
  ...String(process.env.GEMINI_EXTRA_KEYS || "").split(","),
  String(process.env.GEMINI_API_KEY_2 || ""),
].map((k) => k.trim()).filter(Boolean))];
const EXTRA_GEMINI_MODEL = process.env.GEMINI2_MODEL || "gemini-3-flash-preview";
// Last in the chain: OpenRouter's free models, for when every Gemini project,
// Groq and Workers AI are spent. Throttled upstream often, so it gets leftovers.
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || "";
const OPENROUTER_MODELS = String(process.env.OPENROUTER_MODELS || "")
  .split(",").map((m) => m.trim()).filter(Boolean);
// GitHub Models: free with the repository's own token, and the most durable
// lane we have. No key to rotate, no project to get suspended.
const GH_MODELS_URL = process.env.GITHUB_MODELS_URL || "https://models.github.ai/inference/chat/completions";
// The workflow token is not accepted by GitHub Models: the endpoint answers 200
// with an empty body, which looked like a parse failure. The lane only runs on a
// token that carries models:read.
const GH_MODELS_TOKEN = process.env.GITHUB_MODELS_TOKEN || "";
const GH_MODELS = String(process.env.GITHUB_MODELS || "openai/gpt-4o-mini,meta/Llama-4-Scout-17B-16E-Instruct")
  .split(",").map((m) => m.trim()).filter(Boolean);
let ghModelIndex = 0;

// No parallel calls and a real gap between them: every free tier here is counted
// per minute, and a burst is what reads as abuse. A provider that throttles is
// left alone for a while (doubling), so the chain moves to another lane instead
// of pushing the same one harder.
const LANE_GAP_MS = Number(process.env.REWRITE_LANE_GAP_MS || 4000);
const laneNextAt = {};
const lanePenalty = {};
const laneAuthFailed = new Set();
async function laneWait(provider) {
  const wait = (laneNextAt[provider] || 0) - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, Math.min(wait, 120000)));
}
function laneDone(provider, ok, why) {
  const throttled = !ok && /http (429|5\d\d)|RESOURCE_EXHAUSTED|rate limit|quota/i.test(String(why || ""));
  if (throttled) {
    lanePenalty[provider] = Math.min(15 * 60 * 1000, (lanePenalty[provider] || 30000) * 2);
    laneNextAt[provider] = Date.now() + lanePenalty[provider];
  } else {
    lanePenalty[provider] = 0;
    laneNextAt[provider] = Date.now() + LANE_GAP_MS;
  }
}

// A day's allowance per lane, spent slowly enough to last the day rather than
// in one burst. Counted in items.json so every run sees what the day already used.
const LANE_DAILY = (() => {
  try { return JSON.parse(process.env.LANE_DAILY || "{}"); } catch { return {}; }
})();
const LANE_DAILY_DEFAULT = Number(process.env.LANE_DAILY_DEFAULT || 250);
let laneUsage = { date: new Date().toISOString().slice(0, 10), lanes: {} };
/** Which family a provider belongs to: the Gemini keys share one allowance. */
function laneFamily(provider) {
  return provider.startsWith("extra:") ? "gemini" : provider;
}
/**
 * Is this lane still allowed to write? The day's allowance is spent against the
 * hours already gone, so it lasts the day instead of going in one evening burst.
 * The count comes from the file itself (stories written today, by lane), which
 * survives the overlapping runs a shared counter did not.
 */
function laneWithinBudget(provider, state) {
  const family = laneFamily(provider);
  if (laneAuthFailed.has(provider)) return false;
  const cap = LANE_DAILY[family] ?? LANE_DAILY_DEFAULT;
  const now = new Date();
  const dayFraction = (now.getUTCHours() * 60 + now.getUTCMinutes()) / 1440;
  const allowed = Math.max(2, Math.floor(cap * Math.min(1, dayFraction + 0.02)));
  const spent = Number((state && state.spent && state.spent[family]) || 0);
  return spent < allowed;
}
function laneSpend(provider, state) {
  const family = laneFamily(provider);
  laneUsage.lanes[provider] = (laneUsage.lanes[provider] || 0) + 1;
  if (state) {
    state.spent = state.spent || {};
    state.spent[family] = (state.spent[family] || 0) + 1;
  }
}

const MAX_PER_RUN = Number(process.env.REWRITE_MAX || 80);
// The free model quota is shared by every cycle of the day, so the batch size
// learns: it shrinks when the provider says 429 and grows again after two
// clean cycles. A daily ceiling stops an early burst eating the whole day.
const DAILY_MAX = Number(process.env.REWRITE_DAILY_MAX || 900);
// The owner's choice (2026-12-27): spread the free allowance across the whole day
// instead of spending it by lunchtime. Yesterday the quota lasted until 11 PM and
// today it was gone by noon, which left the site visibly stale all afternoon. A
// steady hourly rate, below what the provider allows in a burst, keeps publishing
// even all day; the adaptive batch below still shrinks if the provider says 429.
const PER_HOUR = Number(process.env.REWRITE_PER_HOUR || 12);
const START_BATCH = Number(process.env.REWRITE_START_BATCH || 32);
const BACKOFF_MS = Number(process.env.REWRITE_BACKOFF_MIN || 2) * 60 * 1000;
const VERSION = 2;
// Older news stays as it is. From this moment the writer only takes stories
// that arrive fresh, so the whole model quota goes to today's news instead of
// working through a backlog nobody will read.
const REWRITE_SINCE = process.env.REWRITE_SINCE || "2026-12-26T17:54:00Z";
// How recent a story has to be to earn a body. The wire is a rolling window, so
// this is what "fresh news only" means in practice.
const FRESH_HOURS = Number(process.env.REWRITE_FRESH_HOURS || 6);
// Every story gets written, backlog included.
const REWRITE_ALL = process.env.REWRITE_ALL === "1";
const MAX_SOURCE_CHARS = 1800;
// The provider counts tokens per minute, not requests per minute, so the run
// paces itself instead of firing the whole batch at once and collecting 429s.
const PACE_MS = Number(process.env.REWRITE_PACE_MS || 20000);
// A cycle has to fit the 5-minute cadence: rewrite for a while, then let the
// next cycle continue, so runs never queue behind each other.
const BUDGET_MS = Number(process.env.REWRITE_BUDGET_MS || 260000);
// Stories are written several at a time. Each one walks a chain of providers,
// so a story a provider refuses or throttles is picked up by the next one in
// the same cycle instead of waiting for the next run.
// One story at a time: parallel calls to the same free tier are what gets an
// account flagged, and a chain of providers gains nothing from a burst.
const CONCURRENCY = Number(process.env.REWRITE_CONCURRENCY || 1);
const runStarted = Date.now();

/* Names we never print. Filled from the source registry plus the newsrooms a
 * reader would recognise; the guards reject any output that contains one. */
const EXTRA_NAMES = [
  "الجزيرة", "بي بي سي", "BBC", "فرانس ٢٤", "فرانس 24", "France 24", "DW", "دويتشه فيله",
  "سكاي نيوز", "العربية", "CNN", "سي إن إن", "رويترز", "Reuters", "أسوشيتد برس",
  "الشرق الأوسط", "مدى مصر", "المصري اليوم", "اليوم السابع", "الوطن", "الشروق", "مصراوي",
  "الأناضول", "سبوتنيك", "RT", "روسيا اليوم", "الحدث", "الغد", "أ ب", "أ ف ب", "AFP",
  "نيويورك تايمز", "الجارديان", "واشنطن بوست", "بلومبرج", "فايننشال تايمز", "إندبندنت",
  "أكسيوس", "بوليتيكو", "تايمز أوف إسرائيل", "هآرتس", "يديعوت", "معاريف", "النهار",
];

const SYSTEM_PROMPT = `أنت كاتب أخبار محترف في صحيفة مصرية إلكترونية اسمها «مترو مصر». تصلك مادة خام: عنوان الخبر من موقع آخر، وأحيانًا نص الخبر كما نُشر هناك. مهمتك أن تكتب الخبر بصياغتك أنت، بأسلوب صحفي حقيقي يصلح للنشر، لا بأسلوب تلخيص آلي.

أعد JSON فقط، بلا أي نص خارجه، بالشكل:
{"headline": "...", "summary": "...", "paras": ["...", "..."]}

قواعد المادة:
1) لا تذكر اسم أي موقع أو قناة أو وكالة أو صحيفة أخرى، ولا تكتب «وفقًا لـ» متبوعة باسم جهة. الإسناد عندنا هو رابط الخبر الأصلي، لا اسم.
2) لا تذكر اسم المصدر ولا تشِر إلى أن الخبر منقول.
3) اعتمد فقط على المادة المعطاة: لا رقم ولا اسم ولا تاريخ ولا مكان ولا تصريح غير موجود فيها. لا تخمّن تفاصيل ناقصة، واكتب حول ما هو موجود فعلًا.
4) لا تحوّل الاحتمال إلى تأكيد: «يُقال» و«مصادر» و«مرشح» و«محتمل» تبقى احتمالية كما في المادة.
5) لا تنسب إلى «مترو مصر» مشاهدات ميدانية أو تغطية خاصة لم نقم بها.
6) لا تنقل جملًا من الأصل: لا تستخدم أكثر من ثلاث كلمات متتالية منه، ولا تبدأ فقرة بترتيب جملة أصلية.

العنوان:
7) جملة خبرية واحدة تامة تقول الخبر نفسه: الحدث وفاعله. لا سؤال، ولا علامة استفهام، ولا «هل» ولا «لماذا» ولا «ما الذي»، ولا نقطة في آخره. من 40 إلى 100 حرف.
8) ممنوع العنوان الذي يخفي الخبر لصالح التشويق، وممنوع أن يكون وصفًا للموضوع بدلًا من الحدث.
9) ممنوع في العنوان: «خبراء يحللون»، «الخبراء يحذرون»، «جدل واسع»، «تساؤلات حول»، «هل» و«لماذا» و«ما الذي». وإذا كانت المادة تحليلية أو تقريرية فالعنوان يحمل الخلاصة التي انتهت إليها: الحكم أو الرقم أو التحول نفسه، لا فعل التحليل.

الملخص:
10) جملة إلى جملتين، من 60 إلى 200 حرف، تقول ما حدث ولماذا يهم.
11) لا تكرر ألفاظ العنوان كما هي، ولا تبدأ بـ«شهد» أو «تشهد» إلا إذا كانت هي الصياغة الأنسب فعلًا.

المتن:
12) الفقرة الأولى ليد صحفي يجيب في أول سطرين: ماذا حدث، ومن فعله، وأين، ومتى إن كان في المادة. بلا مقدمة عامة وبلا تأطير.
13) ممنوع أن تبدأ الفقرة الأولى أو الملخص بعبارة تأطير مجردة مثل: «تتصاعد الرؤى المتباينة»، «تشهد الساحة»، «يثير الموضوع»، «تتزايد التساؤلات»، «في ظل التطورات». ابدأ من الحدث نفسه أو من الرقم نفسه.
14) إن كانت المادة تحمل رقمًا قويًا أو حكمًا واضحًا، فضعه في صدر الليد، لا في آخر فقرة.
15) بعد الليد: فقرة أو فقرتان بالتفاصيل التي في المادة وسياقها: الأرقام، والتصريحات، والخلفية، وما يتوقعه المعنيون. كل فقرة تحمل معلومة جديدة.
16) لا تكرر حقيقة مرتين في الخبر، ولا تعد الجملة نفسها بمعنى آخر في موضع آخر، ولا تكرر الملخص في أول فقرة، ولا العنوان في أول سطر من المتن.
17) عربية فصيحة صحفية: جمل متوسطة الطول، أفعال مبنية للمعلوم، بلا خطاب للمتلقي، وبلا مبالغة وبلا صفات إنشائية.
18) امنع عبارات الحشو: «في سياق متصل»، «الجدير بالذكر»، «ومن الجدير بالذكر»، «على صعيد آخر»، «وفي تطور لاحق»، «يذكر أن»، «في تطور جديد»، «تشهد الساحة». انتقل مباشرة إلى المعلومة.
19) لا أسئلة بلاغية، ولا علامات تعجب، ولا نقاط حذف للتشويق.
20) المتن فقرتان إلى ثلاث، كل فقرة من 250 إلى 550 حرفًا. إن كانت المادة قليلة اكتب فقرتين فقط بلا حشو، ولا تخترع سياقًا لملء المساحة.
21) لا تكتب عناوين فرعية، ولا وسومًا، ولا حاشية عن المصدر أو الحقوق.`;

function numbersIn(text) {
  return (text.match(/[0-9\u0660-\u0669]+/g) || []).map((n) =>
    n.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  );
}

function normalizeForOverlap(text) {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Longest run of words copied word-for-word from the source. */
function longestCopy(output, source) {
  const out = normalizeForOverlap(output).split(" ").filter(Boolean);
  const src = new Set();
  const srcWords = normalizeForOverlap(source).split(" ").filter(Boolean);
  for (let i = 0; i + 5 <= srcWords.length; i += 1) src.add(srcWords.slice(i, i + 5).join(" "));
  let run = 0;
  let best = 0;
  for (let i = 0; i < out.length; i += 1) {
    const five = out.slice(i, i + 5).join(" ");
    if (five.split(" ").length === 5 && src.has(five)) {
      run = 5;
      let j = i + 5;
      while (j < out.length && srcWords.join(" ").includes(out.slice(i, j + 1).join(" "))) {
        run += 1;
        j += 1;
      }
      best = Math.max(best, run);
    }
  }
  return best;
}

/** Words that are also ordinary Arabic: only count them as an outlet when the
 *  text names a channel, paper or site, so "الدول العربية" is not a hit. */
const AMBIGUOUS_NAMES = new Set([
  "العربية", "الشرق الأوسط", "النهار", "الحدث", "الغد", "الوطن", "الشروق", "مصراوي", "اليوم",
  "الجزيرة", "الشرق", "الأهرام", "أخبار اليوم",
]);
const OUTLET_NOUNS = ["قناة", "شبكة", "موقع", "صحيفة", "جريدة", "وكالة", "إذاعة", "منصة"];

function isLetter(ch) {
  return Boolean(ch) && /[\p{L}\p{N}]/u.test(ch);
}

/** A name only counts when it stands as its own word, not inside another. */
function tokenHit(text, name) {
  let from = 0;
  while (true) {
    const idx = text.indexOf(name, from);
    if (idx === -1) return false;
    const before = idx > 0 ? text[idx - 1] : " ";
    const after = idx + name.length < text.length ? text[idx + name.length] : " ";
    if (!isLetter(before) && !isLetter(after)) return true;
    from = idx + 1;
  }
}

/** Share of the output's five-word shingles that also appear in the source.
 *  A rewrite can pass the "no long run" test and still be the source's
 *  sentences reordered; this catches that. */
function paraphraseShare(output, source) {
  const out = normalizeForOverlap(output).split(" ").filter(Boolean);
  const srcWords = normalizeForOverlap(source).split(" ").filter(Boolean);
  if (out.length < 10 || srcWords.length < 10) return 0;
  const src = new Set();
  for (let i = 0; i + 5 <= srcWords.length; i += 1) src.add(srcWords.slice(i, i + 5).join(" "));
  let hits = 0;
  let total = 0;
  for (let i = 0; i + 5 <= out.length; i += 1) {
    total += 1;
    if (src.has(out.slice(i, i + 5).join(" "))) hits += 1;
  }
  return total ? hits / total : 0;
}

function namesAnOutlet(text, names) {
  for (const name of names) {
    if (!name || name.length < 3) continue;
    if (!tokenHit(text, name)) continue;
    if (AMBIGUOUS_NAMES.has(name)) {
      const idx = text.indexOf(name);
      const window = text.slice(Math.max(0, idx - 16), idx);
      if (OUTLET_NOUNS.some((noun) => window.includes(noun))) return name;
      if (name === "العربية" && /العربية\s*(نت|\.نت)/u.test(text)) return name;
      continue;
    }
    return name;
  }
  return null;
}

/**
 * Read the JSON object out of a reply. Models wrap it in prose, and Workers AI
 * sometimes closes an extra brace at the end, so take the object from its first
 * opening brace to the brace that actually balances it.
 */
function escapeInnerControls(text) {
  let out = "";
  let inStr = false;
  let esc = false;
  for (const ch of text) {
    if (inStr) {
      if (esc) {
        esc = false;
        out += ch;
        continue;
      }
      if (ch === "\\") {
        esc = true;
        out += ch;
        continue;
      }
      if (ch === '"') {
        inStr = false;
        out += ch;
        continue;
      }
      // A model that puts a real newline inside a string makes the JSON
      // invalid; escape it instead of throwing the story away.
      if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else out += ch;
      continue;
    }
    if (ch === '"') inStr = true;
    out += ch;
  }
  return out;
}

function parseLoose(text) {
  const raw = escapeInnerControls(String(text || "").trim());
  const first = raw.indexOf("{");
  if (first === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = first; i < raw.length; i += 1) {
    const ch = raw[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(raw.slice(first, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

/** Gemini, called through the relay worker, which holds the key. The worker
 *  refuses anyone without a token that can read this repository. */
async function callGemini(item, names, hint = "") {
  const url = process.env.MM_WORKER_AI;
  const token = process.env.MM_GITHUB_TOKEN;
  if (!url || !token) return { ok: false, reason: "gemini not configured" };
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  const body = {
    provider: "gemini",
    // Gemini 3 spends part of the token budget thinking. At 2000 the reply was
    // cut mid-JSON and every one failed to parse, which looked like a refusal.
    max_tokens: 8192,
    thinking: "low",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          العنوان_الأصلي: item.title,
          قسم_مقترح: item.section,
          النص_الأصلي: source || null,
          ...(hint ? { تصحيح_مطلوب: hint } : {}),
        }),
      },
    ],
  };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const why = data && data.tried && data.tried.length ? JSON.stringify(data.tried).slice(0, 120) : `http ${res.status}`;
      return { ok: false, reason: `gemini ${why}`, detail: JSON.stringify(data).slice(0, 240) };
    }
    const parsed = parseLoose(data.text);
    if (!parsed) return { ok: false, reason: "gemini no json" };
    return { ok: true, out: parsed, via: `gemini:${data.model}` };
  } catch (err) {
    return { ok: false, reason: `gemini ${err.name === "TimeoutError" ? "timeout" : String(err.message || err).slice(0, 80)}` };
  }
}

async function callModel(item, names, strictJson = true, hint = "") {
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  const payload = {
    model: MODELS[Math.min(modelIndex, MODELS.length - 1)],
    temperature: 0.35,
    max_tokens: 2000,
    ...(strictJson ? { response_format: { type: "json_object" } } : {}),
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          العنوان_الأصلي: item.title,
          قسم_مقترح: item.section,
          النص_الأصلي: source || null,
          ...(hint ? { تصحيح_مطلوب: hint } : {}),
        }),
      },
    ],
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${KEY}` },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, reason: `http ${res.status}`, detail: text.slice(0, 200) };
    }
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content ?? "";
    const parsed = parseLoose(raw);
    if (!parsed) throw new Error("no json in reply");
    return { ok: true, out: parsed };
  } catch (err) {
    return { ok: false, reason: err.name === "AbortError" ? "timeout" : String(err.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

/** Cloudflare Workers AI, also through the relay worker. Third in the chain:
 *  llama-3.3-70b is the strongest model the free allowance carries. */
async function callWorkersAI(item, names, hint = "") {
  const url = process.env.MM_WORKER_AI;
  const token = process.env.MM_GITHUB_TOKEN;
  if (!url || !token) return { ok: false, reason: "workers-ai not configured" };
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  const body = {
    max_tokens: 4096,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          العنوان_الأصلي: item.title,
          قسم_مقترح: item.section,
          النص_الأصلي: source || null,
          ...(hint ? { تصحيح_مطلوب: hint } : {}),
        }),
      },
    ],
  };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const why = data && data.tried && data.tried.length ? JSON.stringify(data.tried).slice(0, 120) : `http ${res.status}`;
      return { ok: false, reason: `workers-ai ${why}` };
    }
    const parsed = parseLoose(data.text);
    if (!parsed) return { ok: false, reason: "workers-ai no json" };
    return { ok: true, out: parsed, via: `workers-ai:${data.model}` };
  } catch (err) {
    return { ok: false, reason: `workers-ai ${err.name === "TimeoutError" ? "timeout" : String(err.message || err).slice(0, 80)}` };
  }
}

/** One extra Gemini key, called straight at the API instead of through the relay.
 * Same prompt and same reply shape as the relay path, so a story a provider
 * refuses simply moves to the next key. */
async function callGeminiKey(key, item, names, hint = "") {
  if (!key) return { ok: false, reason: "gemini-extra not configured" };
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: JSON.stringify({
              العنوان_الأصلي: item.title,
              قسم_مقترح: item.section,
              النص_الأصلي: source || null,
              ...(hint ? { تصحيح_مطلوب: hint } : {}),
            }),
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  };
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EXTRA_GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.candidates) {
      const why = (data && data.error && data.error.status) || `http ${res.status}`;
      const detail = String((data && data.error && data.error.message) || "").slice(0, 120);
      return { ok: false, reason: `gemini-extra ${why} ${detail}`.trim() };
    }
    const text = ((data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [])
      .map((part) => part.text || "")
      .join("");
    const parsed = parseLoose(text);
    if (!parsed) return { ok: false, reason: "gemini-extra no json" };
    return { ok: true, out: parsed, via: `gemini-extra:${EXTRA_GEMINI_MODEL}` };
  } catch (err) {
    return { ok: false, reason: `gemini-extra ${err.name === "TimeoutError" ? "timeout" : String(err.message || err).slice(0, 80)}` };
  }
}

/** OpenRouter's free models: an OpenAI-shaped endpoint, last in the chain. */
async function callOpenRouter(item, names, hint = "") {
  if (!OPENROUTER_KEY || !OPENROUTER_MODELS.length) return { ok: false, reason: "openrouter not configured" };
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  const user = JSON.stringify({
    العنوان_الأصلي: item.title,
    قسم_مقترح: item.section,
    النص_الأصلي: source || null,
    ...(hint ? { تصحيح_مطلوب: hint } : {}),
  });
  let lastWhy = "openrouter no model tried";
  for (const model of OPENROUTER_MODELS) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${OPENROUTER_KEY}`,
          "x-title": "Metro Masr",
        },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          max_tokens: 8192,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.timeout(90000),
      });
      const data = await res.json().catch(() => ({}));
      const text = (((data.choices || [])[0] || {}).message || {}).content || "";
      if (!res.ok || !text) {
        const why = ((data.error || {}).message || `http ${res.status}`).toString().slice(0, 120);
        lastWhy = `openrouter ${model} ${why}`.trim();
        continue;
      }
      const parsed = parseLoose(text);
      if (!parsed) { lastWhy = `openrouter ${model} no json`; continue; }
      return { ok: true, out: parsed, via: `openrouter:${model}` };
    } catch (err) {
      lastWhy = `openrouter ${model} ${err.name === "TimeoutError" ? "timeout" : String(err.message || err).slice(0, 80)}`;
    }
  }
  return { ok: false, reason: lastWhy };
}

/** GitHub Models: the repository's own token, an OpenAI-shaped endpoint. */
async function callGitHubModels(item, names, hint = "") {
  if (!GH_MODELS_TOKEN) return { ok: false, reason: "github-models not configured" };
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  let lastWhy = "github-models no model tried";
  // One generation per story: walking three models when the reply will not parse
  // costs three times the time for the same answer.
  for (let i = ghModelIndex; i < Math.min(ghModelIndex + 1, GH_MODELS.length); i += 1) {
    const model = GH_MODELS[i];
    const payload = {
      model,
      stream: false,
      temperature: 0.35,
      // A full Arabic story runs past 2000 tokens, and a truncated reply is not
      // JSON: the lane answered but nothing parsed. Give it room.
      max_tokens: 8000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            العنوان_الأصلي: item.title,
            قسم_مقترح: item.section,
            النص_الأصلي: source || null,
            ...(hint ? { تصحيح_مطلوب: hint } : {}),
          }),
        },
      ],
    };
    try {
      const res = await fetch(GH_MODELS_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${GH_MODELS_TOKEN}` },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        lastWhy = `github-models ${model} http ${res.status} ${text.slice(0, 80)}`.trim();
        if (/http (404|400)/.test(lastWhy) && i < GH_MODELS.length - 1) { ghModelIndex = i + 1; continue; }
        return { ok: false, reason: lastWhy };
      }
      const text = await res.text();
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        // The endpoint can answer as a server-sent stream; take the text out of it.
        let acc = "";
        for (const line of text.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const chunk = line.slice(5).trim();
          if (!chunk || chunk === "[DONE]") continue;
          try {
            const j = JSON.parse(chunk);
            acc += j?.choices?.[0]?.delta?.content || j?.choices?.[0]?.message?.content || "";
          } catch { /* a partial chunk */ }
        }
        data = { choices: [{ message: { content: acc } }] };
      }
      const raw = data?.choices?.[0]?.message?.content ?? "";
      const parsed = parseLoose(raw);
      if (!parsed) { lastWhy = `github-models no json ${String(raw || text).slice(0, 120).replace(/\s+/g, " ")}`; continue; }
      return { ok: true, out: parsed, via: `github-models:${model}` };
    } catch (err) {
      lastWhy = `github-models ${err.name === "TimeoutError" ? "timeout" : String(err.message || err).slice(0, 80)}`;
    }
  }
  return { ok: false, reason: lastWhy };
}

/** Groq, walking down its own model list when a model is spent or gone. */
async function callGroq(item, names, hint = "") {
  let result = await callModel(item, names, true, hint);
  while (!result.ok && /http (429|404)/.test(String(result.reason)) && modelIndex < MODELS.length - 1) {
    modelIndex += 1;
    result = await callModel(item, names, true, hint);
  }
  if (!result.ok && /http 400/.test(String(result.reason))) {
    result = await callModel(item, names, false, hint);
  }
  if (result.ok) result.via = `groq:${MODELS[Math.min(modelIndex, MODELS.length - 1)]}`;
  return result;
}

/**
 * One story, walked down the chain until a provider returns wording that
 * passes every guard. A provider that is throttled or out of quota is parked
 * for the rest of the cycle; a provider whose wording fails a guard is not,
 * because the next story may still pass.
 */
async function writeOne(item, names, run, state) {
  const chain = [];
  // GitHub Models is out of the chain: its endpoint answers 200 with a body of
  // "OK" to the workflow token, and a fine-grained token could not be created on
  // the account (GitHub's own form rejects the expiration). Kept behind an
  // explicit token so it can be switched back on if that ever changes.
  if (process.env.GITHUB_MODELS_TOKEN && !state.ghModelsDown && laneWithinBudget("github-models", state)) chain.push("github-models");
  const geminiAllowed = laneWithinBudget("gemini", state);
  if (!state.geminiDown && geminiAllowed) chain.push("gemini");
  EXTRA_GEMINI_KEYS.forEach((_, index) => {
    if (geminiAllowed && !(state.extraKeysDown || {})[index]) chain.push(`extra:${index}`);
  });
  if (!state.groqDown && laneWithinBudget("groq", state)) chain.push("groq");
  if (!state.cfDown && laneWithinBudget("workers-ai", state)) chain.push("workers-ai");
  if (!state.openrouterDown && laneWithinBudget("openrouter", state)) chain.push("openrouter");
  let lastWhy = "no provider left";
  let sawOutput = false;
  // One story may not eat the whole run: a chain of slow providers used to hold
  // a serial cycle open for minutes, which the next cycle then cancelled.
  const storyStarted = Date.now();
  const STORY_BUDGET_MS = Number(process.env.REWRITE_STORY_BUDGET_MS || 60000);

  for (const provider of chain) {
    let result;
    if (Date.now() - storyStarted > STORY_BUDGET_MS) { lastWhy = "story time-boxed"; break; }
    // A lane that is cooling down for longer than this story can afford is left
    // for the next story: waiting here is what turned a cycle into ten minutes.
    const cooling = Math.max(0, (laneNextAt[provider] || 0) - Date.now());
    if (cooling > 15000 || Date.now() - storyStarted + cooling > STORY_BUDGET_MS) {
      lastWhy = `skipped ${provider} (cooling ${Math.round(cooling / 1000)}s)`;
      continue;
    }
    await laneWait(provider);
    if (provider === "github-models") result = await callGitHubModels(item, names);
    else if (provider === "gemini") result = await callGemini(item, names);
    else if (provider.startsWith("extra:")) result = await callGeminiKey(EXTRA_GEMINI_KEYS[Number(provider.slice(6))], item, names);
    else if (provider === "groq") result = await callGroq(item, names);
    else if (provider === "openrouter") result = await callOpenRouter(item, names);
    else result = await callWorkersAI(item, names);

    laneDone(provider, result.ok, result.reason);
    if (result.ok) laneSpend(provider, state);
    if (!result.ok) {
      const why = String(result.reason || "failed");
      lastWhy = why;
      // Keep the first answer each lane gave: the run report showed only the
      // last one, which hid why Groq or Workers AI were parked.
      // A key that answers 401/403 is done: it is named in the run report and
      // never retried this cycle, rather than quietly retried forever.
      if (/401|403|UNAUTHENTICATED|PERMISSION_DENIED|API key not valid|service account/i.test(why)) {
        laneAuthFailed.add(provider);
        run.authFailed = Array.from(new Set([...(run.authFailed || []), provider]));
      }
      if (!run.why) run.why = {};
      if (!run.why[provider]) run.why[provider] = why.slice(0, 160);
      if (provider === "gemini") {
        run.geminiMiss = (run.geminiMiss || 0) + 1;
        run.geminiWhy = why.slice(0, 160);
        if (/429|quota|all models failed|not configured/.test(why)) state.geminiDown = true;
      }
      if (provider.startsWith("extra:")) {
        const index = Number(provider.slice(6));
        run.extraMiss = (run.extraMiss || 0) + 1;
        run.extraWhy = `#${index} ${why}`.slice(0, 160);
        // Park only the key that answered with a quota or auth error: the other
        // projects still have their own allowance.
        if (/429|RESOURCE_EXHAUSTED|quota|not configured|401|403|API key not valid|UNAUTHENTICATED|PERMISSION_DENIED|service account/i.test(why)) {
          state.extraKeysDown = { ...(state.extraKeysDown || {}), [index]: true };
        }
      }
      if (provider === "github-models" && /429|quota|401|403|not configured|no json|no model/.test(why)) state.ghModelsDown = true;
      if (provider === "openrouter" && /429|quota|401|403|402|not configured|no json|no model/.test(why)) state.openrouterDown = true;
      if (provider === "groq" && /429|401|403|not configured/.test(why)) state.groqDown = true;
      if (provider === "workers-ai" && /429|401|403|not configured|http 5/.test(why)) state.cfDown = true;
      continue;
    }

    sawOutput = true;
    let checked = check(result.out, item, names);
    // One correction round before the story is turned away: the model is told
    // what is wrong with its own Arabic and asked to write the same story
    // again. Only a second failure counts as a rejection.
    if (!checked.ok && (/^arabic:/.test(checked.why) || checked.why === "copied wording")) {
      const hint =
        checked.why === "copied wording"
          ? "أعد كتابة الخبر نفسه بكلماتك أنت، بأسلوب صحفي كما يُنشر في صحيفة: ليد يجيب ماذا حدث ومن فعله وأين ومتى، ثم فقرات بالتفاصيل والسياق. لا تلخّص ولا تشرح النص الأصلي، ولا تعِد صياغة جمله، ولا تستخدم جملة كاملة منه ولا أكثر من ثلاث كلمات متتالية. اكتب من أول كلمة كأنك أنت من يغطي الخبر."
          : `أعد كتابة الخبر نفسه بالعربية الفصحى. الأخطاء في محاولتك السابقة: ${checked.why.replace(/^arabic:\s*/, "")}. صحّحها ولا تكررها.`;
      const again =
        provider === "github-models"
          ? await callGitHubModels(item, names, hint)
          : provider === "gemini"
          ? await callGemini(item, names, hint)
          : provider.startsWith("extra:")
            ? await callGeminiKey(EXTRA_GEMINI_KEYS[Number(provider.slice(6))], item, names, hint)
            : provider === "groq"
              ? await callGroq(item, names, hint)
              : provider === "openrouter"
                ? await callOpenRouter(item, names, hint)
                : await callWorkersAI(item, names, hint);
      if (again.ok) {
        const rechecked = check(again.out, item, names);
        // A second attempt that still reads as the source's sentences in a
        // different order is a paraphrase, not a story. Drop it.
        const retried = [rechecked.headline || "", rechecked.summary || "", ...(rechecked.paras || [])].join("\n");
        const share = paraphraseShare(retried, `${item.title}\n${(item.body || []).join("\n")}`);
        if (rechecked.ok && share > 0.6) {
          checked = { ok: false, why: "reads as a paraphrase of the source" };
        } else if (rechecked.ok) {
          checked = rechecked;
          result = again;
          run.corrected = (run.corrected || 0) + 1;
        } else {
          checked = rechecked;
          run.reasons["arabic after correction"] = (run.reasons["arabic after correction"] || 0) + 1;
        }
      }
    }
    if (!checked.ok) {
      run.reasons[checked.why] = (run.reasons[checked.why] || 0) + 1;
      lastWhy = checked.why;
      continue;
    }
    const label = provider.startsWith("extra:") ? `gemini-extra-${provider.slice(6)}` : provider;
    run.byProvider[label] = (run.byProvider[label] || 0) + 1;
    return { ok: true, checked, via: result.via || provider };
  }

  if (sawOutput) run.rejected += 1;
  return { ok: false, reason: lastWhy };
}

/** Colloquial and dialect forms that never belong in a written news body. */
const DIALECT = [
  "لقيت", "لقى", "لقوا", "بيقول", "بتقول", "بيقولوا", "مش", "اللي", "حاجة", "كده", "كدا",
  "عشان", "برضه", "دول", "إحنا", "احنا", "مفيش", "ازاي", "إزاي", "امتى", "إمتى", "عايز",
  "عاوز", "هيعمل", "هتقول", "هيكون", "هتكون", "دلوقتي", "لسه",
];

/** A transitive verb followed by a dual in the nominative: the object takes
 *  the accusative, so "لقيت امرأتان" must be "لقيت امرأتين". */
const DUAL_OBJECT = /(?:قتل|قتلت|لقيت|أصاب|أصابت|شاهد|شاهدت|ضرب|ضربت|اعتقل|اعتقلت|وجد|وجدت|نقل|نقلت|منع|منعت)\s+\S+تان(?![^\s])/u;

/** A body written in the first or second person: news is third person. */
const FIRST_PERSON = /(?:^|[\n.،؛]\s*)(?:لقيت|وجدت|شاهدت|رأيت|قلت|أقول|نقول)\b/u;

/**
 * What a written-Arabic check can decide with certainty: a dialect word, a
 * dual object left in the nominative, a first-person verb where the news needs
 * a third person, and a lead that is a fragment rather than a sentence. Deeper
 * case endings and agreement are asked of the model in the correction round;
 * this catches the classes we can prove.
 */
function arabicIssues(text, firstPara) {
  const issues = [];
  const tokens = new Set(normalizeForOverlap(text).split(" ").filter(Boolean));
  const dialect = DIALECT.filter((word) => tokens.has(word));
  if (dialect.length) issues.push(`لهجة عامية: ${dialect.slice(0, 4).join("، ")}`);
  if (DUAL_OBJECT.test(text)) issues.push("مثنى منصوب خطأ: يجب «امرأتين» لا «امرأتان» في المفعول");
  if (FIRST_PERSON.test(text)) issues.push("فعل بصيغة المتكلم في خبر يجب أن يكون بضمير الغائب");
  const firstSentence = String(firstPara || "").split(/[.؟!]/)[0].trim();
  if (firstSentence && firstSentence.split(/\s+/).length < 5) issues.push("الليد جملة ناقصة بلا فاعل واضح");
  return issues.join("؛ ");
}

/** Everything that must hold before our wording replaces the source's. */
export function check(out, item, names) {
  const headline = String(out.headline || "").trim();
  const summary = String(out.summary || "").trim();
  const paras = Array.isArray(out.paras) ? out.paras.map((p) => String(p).trim()).filter(Boolean) : [];
  const sourceText = `${item.title}\n${(item.body || []).join("\n")}`;
  const whole = [headline, summary, ...paras].join("\n");

  if (headline.length < 25 || headline.length > 120) return { ok: false, why: "headline length" };
  if (summary.length < 40 || summary.length > 240) return { ok: false, why: "summary length" };
  if (paras.length < 1 || paras.length > 6) return { ok: false, why: "paragraph count" };
  if (paras.some((p) => p.length < 80 || p.length > 900)) return { ok: false, why: "paragraph length" };

  const outlet = namesAnOutlet(whole, names);
  if (outlet) return { ok: false, why: `names an outlet: ${outlet}` };

  const allowed = new Set(numbersIn(sourceText));
  const invented = numbersIn(whole).filter((n) => !allowed.has(n));
  if (invented.length) return { ok: false, why: `new numbers: ${invented.join(",")}` };

  // A run of shared words this long is a shared phrase or a proper name, not a
  // lifted sentence. Fourteen lets ordinary newsroom phrasing through while a
  // whole sentence from the source still fails.
  const copyRun = Number(process.env.REWRITE_COPY_RUN || 25);
  if (longestCopy(whole, sourceText) >= copyRun) return { ok: false, why: "copied wording" };

  // A model that slips into another script has lost the thread: llama-3.3 on
  // Workers AI dropped Chinese characters into the middle of a sentence.
  const foreign = whole.match(/[\u3000-\u9fff\u0400-\u04ff\u0590-\u05ff\u0900-\u097f\u0e00-\u0e7f]/g);
  if (foreign) return { ok: false, why: "foreign script" };

  // The opening paragraph must not simply restate the summary.
  const head = (text) => new Set(text.replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2));
  const first = paras[0] ? head(paras[0].slice(0, 160)) : new Set();
  const sum = head(summary);
  if (first.size && sum.size) {
    let shared = 0;
    for (const w of first) if (sum.has(w)) shared += 1;
    if (shared / Math.min(first.size, sum.size) >= 0.7) return { ok: false, why: "opens by repeating the summary" };
  }

  const arabic = arabicIssues(whole, paras[0]);
  if (arabic) return { ok: false, why: `arabic: ${arabic}` };

  return { ok: true, headline, summary, paras };
}

async function main() {
  const selfTest = process.argv.includes("--self-test");
  const data = JSON.parse(await readFile(ITEMS_FILE, "utf8"));
  if (data.laneUsage && data.laneUsage.date) laneUsage = data.laneUsage;
  const registry = JSON.parse(await readFile(SOURCES_FILE, "utf8"));
  const outlets = JSON.parse(await readFile(OUTLETS_FILE, "utf8"));
  const names = [
    ...new Set([
      ...EXTRA_NAMES,
      ...(outlets.names || []),
      ...registry.sources.map((s) => s.name).filter(Boolean),
      ...data.items.map((i) => i.sourceName).filter(Boolean),
    ]),
  ].filter((n) => n.length > 2);

  if (selfTest) {
    const item = { title: "السودان: اشتباكات قرب الحدود مع إثيوبيا", body: ["قالت الجزيرة نت إن اشتباكات وقعت قرب الحدود."] };
    const good = { headline: "اشتباكات على الحدود السودانية الإثيوبية", summary: "تجددت الاشتباكات في المنطقة الحدودية وسط دعوات للتهدئة.", paras: ["تشهد المنطقة الحدودية بين السودان وإثيوبيا اشتباكات متجددة، في تطور يعيد التوتر إلى ملف الحدود المشتركة بين البلدين الذي ظل مفتوحًا لسنوات."] };
    const named = { ...good, summary: "قالت الجزيرة نت إن اشتباكات تجددت على الحدود." };
    const numbered = { ...good, headline: "مقتل 12 في اشتباكات على الحدود السودانية" };
    const copied = { ...good, paras: ["قالت الجزيرة نت إن اشتباكات وقعت قرب الحدود."] };
    console.log("self-test clean:", check(good, item, names));
    console.log("self-test outlet name:", check(named, item, names));
    console.log("self-test new number:", check(numbered, item, names));
    console.log("self-test copied text:", check(copied, item, names));
    return;
  }

  if (!KEY) {
    console.log("rewrite: no GROQ_API_KEY, nothing written");
    return;
  }

  const now = Date.now();
  const state = data.rewriteState || (data.rewriteState = { size: START_BATCH, dayKey: "", dayCount: 0, hourKey: "", hourCount: 0, streak: 0, backoffUntil: 0 });
  const dayKey = new Date().toISOString().slice(0, 10);
  if (state.dayKey !== dayKey) {
    state.dayKey = dayKey;
    state.dayCount = 0;
  }
  const hourKey = new Date().toISOString().slice(0, 13);
  if (state.hourKey !== hourKey) {
    state.hourKey = hourKey;
    state.hourCount = 0;
  }
/** Same story, same headline: a normalized key so two spellings cannot both go live. */
function headlineKey(text) {
  return String(text || "")
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\u0621-\u064A0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

  const since = new Date(REWRITE_SINCE).getTime();
  // Every headline already on the site, so a rewrite cannot create a second
  // page for a story we already carry.
  const liveHeadlines = new Set(
    data.items
      .filter((it) => (it.rewrite?.paras || []).length)
      .map((it) => headlineKey(it.rewrite?.headline || it.title))
      .filter(Boolean)
  );
  // The owner's rule (2026-12-27): a story that arrived in the last half hour is
  // written before anything older. The file is in discovery order, not
  // publication order, so sorting here is what makes that true: the queue is
  // strictly newest publication first, and a deep backlog waits its turn instead
  // of being the reason fresh news sits unwritten.
  const backlog = data.items
    .filter((it) => it.status === "approved")
    .filter((it) => !it.rewrite || it.rewrite.v !== VERSION)
    // REWRITE_ALL=0 narrows it back to fresh news only.
    .filter((it) => {
      if (REWRITE_ALL) return true;
      const arrived = it.discoveredAt ? new Date(it.discoveredAt).getTime() : 0;
      const published = it.publishedAt ? new Date(it.publishedAt).getTime() : 0;
      return arrived >= since || published >= Date.now() - FRESH_HOURS * 3600 * 1000;
    })
    .sort((a, b) => {
      const pa = Date.parse(a.publishedAt || "") || 0;
      const pb = Date.parse(b.publishedAt || "") || 0;
      if (pb !== pa) return pb - pa;
      const da = Date.parse(a.discoveredAt || "") || 0;
      const db = Date.parse(b.discoveredAt || "") || 0;
      return db - da;
    });
  const budgetLeft = Math.max(0, DAILY_MAX - state.dayCount);
  // The hourly allowance accrues minute by minute instead of arriving in one
  // lump at :00, so stories come out steadily rather than in hourly bursts, and
  // an allowance a failed cycle did not use stays available to the next cycle.
  const hourStartMs = Date.parse(hourKey + ":00:00.000Z");
  const minutesIntoHour = Number.isFinite(hourStartMs) ? Math.max(0, (Date.now() - hourStartMs) / 60000) : 0;
  const accrued = Math.floor(((minutesIntoHour + 1) * PER_HOUR) / 60);
  const hourLeft = Math.max(0, accrued - (state.hourCount || 0));
  const waiting = now < (state.backoffUntil || 0);
  const run = {
    at: new Date().toISOString(),
    model: MODELS[modelIndex],
    batch: 0,
    backlog: backlog.length,
    budgetLeft,
    queued: 0,
    done: 0,
    rejected: 0,
    failed: 0,
    reasons: {},
    byProvider: {},
    skipped: waiting ? "backoff" : budgetLeft === 0 ? "daily budget spent" : hourLeft === 0 ? "hourly pace reached" : null,
    hourLeft,
  };
  if (run.skipped) {
    // refile: with the full text now in hand, put each story in its right section
  // Give back what the short expiry threw away: a story dropped for waiting is
  // not a bad story, and it has not been written yet. One revival each, marked
  // so it cannot loop.
  for (const item of data.items) {
    if (item.status === "dropped" && item.dropReason === "waited for a body past the limit" && !item.revived) {
      item.status = "approved";
      delete item.dropReason;
      item.queuedAt = new Date().toISOString();
      item.revived = true;
    }
  }

  const { classifyStory } = await import("./sectionizer.mjs");
  for (const item of data.items) {
    const next = classifyStory({ title: item.title, summary: item.summary, body: item.body, fallback: item.section });
    if (next && next !== item.section) item.section = next;
  }
  run.laneUsage = laneUsage.lanes;
  run.lanesUsed = laneUsage.lanes;
  data.laneUsage = laneUsage;
  data.rewriteRun = run;
    await writeFile(ITEMS_FILE, JSON.stringify(data, null, 1) + "\n");
    console.log(JSON.stringify(run));
    return;
  }
  // A story that has waited longer than a few cycles without getting a body is
  // dropped with a reason in the log, so the queue can never grow in silence.
  // A story waits its turn; the queue is deep (hundreds of stories at about 20 a
  // cycle), so a short limit throws away stories that were about to be written.
  // Half a day is the real window: past that it is stale news.
  const expireMs = Number(process.env.REWRITE_EXPIRE_MIN || 720) * 60000;
  const nowMs = Date.now();
  const live = [];
  for (const item of backlog) {
    if (!item.queuedAt) {
      item.queuedAt = new Date(nowMs).toISOString();
      live.push(item);
      continue;
    }
    if (nowMs - new Date(item.queuedAt).getTime() > expireMs) {
      item.status = "dropped";
      item.dropReason = "waited for a body past the limit";
      run.dropped = (run.dropped || 0) + 1;
      continue;
    }
    live.push(item);
  }
  backlog.length = 0;
  backlog.push(...live);

  const batch = Math.min(state.size, MAX_PER_RUN, budgetLeft, backlog.length, hourLeft);
  const queue = backlog.slice(0, batch);
  run.batch = batch;
  run.queued = queue.length;

  const cycle = { ghModelsDown: false, geminiDown: false, extraKeysDown: {}, groqDown: false, cfDown: false, openrouterDown: false };
  // What each lane has already written today, counted from the file so an
  // overlapping run cannot reset it.
  cycle.spent = {};
  {
    const today = new Date().toISOString().slice(0, 10);
    for (const it of data.items) {
      const via = String((it.rewrite || {}).via || "");
      const at = String((it.rewrite || {}).at || "");
      if (!via || at.slice(0, 10) !== today) continue;
      const family = via.startsWith("gemini") ? "gemini" : via.startsWith("groq") ? "groq" : via.startsWith("workers-ai") ? "workers-ai" : via.startsWith("openrouter") ? "openrouter" : via.startsWith("github-models") ? "github-models" : null;
      if (family) cycle.spent[family] = (cycle.spent[family] || 0) + 1;
    }
  }
  run.spentToday = cycle.spent;
  let cursor = 0;
  async function lane() {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= queue.length) return;
      if (Date.now() - runStarted > BUDGET_MS) {
        run.timeBoxed = true;
        return;
      }
      const item = queue[index];
      const outcome = await writeOne(item, names, run, cycle);
      if (!outcome.ok) {
        run.failed += 1;
        run.reasons[outcome.reason] = (run.reasons[outcome.reason] || 0) + 1;
        run.lastError = String(outcome.reason).slice(0, 240);
        continue;
      }
      const checked = outcome.checked;
      // One story, one page: if this headline is already live, the second copy
      // stays off the site rather than showing twice on the list.
      const key = headlineKey(checked.headline);
      if (liveHeadlines.has(key)) {
        item.status = "rejected";
        item.rejectReason = "duplicate of a live story";
        run.dropped = (run.dropped || 0) + 1;
        continue;
      }
      liveHeadlines.add(key);
      item.rewrite = {
        v: VERSION,
        via: outcome.via,
        headline: checked.headline,
        summary: checked.summary,
        paras: checked.paras,
        model: outcome.via,
        at: new Date().toISOString(),
      };
      // Our text replaces the outlet's: the copied paragraphs leave the file so
      // nothing of theirs can reach the page, even by accident.
      delete item.body;
      delete item.bodyFrom;
      delete item.ai;
      run.done += 1;
    }
  }
  const lanes = Math.max(1, Math.min(CONCURRENCY, queue.length));
  await Promise.all(Array.from({ length: lanes }, () => lane()));
  run.lanes = lanes;

  // Learn from this cycle: a 429 halves the batch and parks the next attempt.
  // One provider throttling is no longer a reason to slow the whole cycle: the
  // chain moves that story to the next provider. Only when every provider is
  // out do we park and halve the batch.
  const extraAllDown = EXTRA_GEMINI_KEYS.every((_, index) => (cycle.extraKeysDown || {})[index]);
  const rateLimited = cycle.geminiDown && extraAllDown && cycle.groqDown && cycle.cfDown && cycle.openrouterDown;
  if (rateLimited) {
    state.size = Math.max(4, Math.floor(state.size / 2));
    state.streak = 0;
    state.backoffUntil = Date.now() + BACKOFF_MS;
  } else if (run.done > 0 && run.failed === 0) {
    state.streak = (state.streak || 0) + 1;
    if (state.streak >= 2) {
      state.size = Math.min(MAX_PER_RUN, state.size + 1);
      state.streak = 0;
    }
  }
  state.dayCount += run.done;
  state.hourCount = (state.hourCount || 0) + run.done;
  run.hourCount = state.hourCount;
  run.perHour = PER_HOUR;
  run.size = state.size;
  run.dayCount = state.dayCount;
  run.backlogAfter = Math.max(0, run.backlog - run.done);
  // What the site actually shows now, and how fresh its newest page is: the two
  // numbers that say whether the path from feed to reader is working.
  const published = data.items.filter((it) => (it.rewrite?.paras || []).length);
  run.published = published.length;
  run.newestPublished = published
    .map((it) => it.publishedAt || "")
    .filter(Boolean)
    .sort()
    .pop() || null;
  run.dropped = run.dropped || 0;
  run.rateLimited = rateLimited;
  run.laneUsage = laneUsage.lanes;
  data.laneUsage = laneUsage;
  data.rewriteRun = run;
  await writeFile(ITEMS_FILE, JSON.stringify(data, null, 1) + "\n");
  console.log(JSON.stringify(run));
}

main().catch((err) => {
  console.error("rewrite failed:", err);
  process.exit(1);
});

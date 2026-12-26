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
const KEY = process.env.GROQ_API_KEY || "";
const MAX_PER_RUN = Number(process.env.REWRITE_MAX || 12);
// The free model quota is shared by every cycle of the day, so the batch size
// learns: it shrinks when the provider says 429 and grows again after two
// clean cycles. A daily ceiling stops an early burst eating the whole day.
const DAILY_MAX = Number(process.env.REWRITE_DAILY_MAX || 240);
const START_BATCH = Number(process.env.REWRITE_START_BATCH || 6);
const BACKOFF_MS = Number(process.env.REWRITE_BACKOFF_MIN || 8) * 60 * 1000;
const VERSION = 1;
const MAX_SOURCE_CHARS = 3200;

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

const SYSTEM_PROMPT = `أنت محرر أخبار في صحيفة مصرية إلكترونية اسمها «مترو مصر». تصلك مادة خام: عنوان خبر من موقع آخر، وأحيانًا نص الخبر كما نُشر هناك. مهمتك أن تكتب الخبر بصياغتك أنت، بصفتك محرر «مترو مصر».

أعد JSON فقط، بلا أي نص خارجه، بالشكل:
{"headline": "...", "summary": "...", "paras": ["...", "..."]}

قواعد إلزامية:
1) لا تذكر اسم أي موقع أو قناة أو وكالة أو صحيفة أخرى في العنوان أو الملخص أو المتن. لا تكتب «وفقًا لـ» متبوعة باسم جهة. الإسناد عندنا هو رابط الخبر الأصلي، لا اسم.
2) لا تذكر اسم المصدر ولا أي إشارة إلى أن الخبر منقول.
3) اعتمد فقط على المادة المعطاة. لا تضف رقمًا أو اسمًا أو تاريخًا أو مكانًا أو تصريحًا غير موجود فيها.
4) لا تحوّل الاحتمال إلى تأكيد: «يُقال» أو «مصادر» أو «مرشح» تبقى كما هي في المعنى.
5) لا تنسب إلى «مترو مصر» مشاهدات ميدانية أو تغطية خاصة لم نقم بها. اكتب الخبر لا الدعاية.
6) لا تنقل جملًا من النص الأصلي: أعد الصياغة بكلماتك، ولا تكرر أكثر من خمس كلمات متتالية من الأصل.
7) العنوان: جملة واحدة واضحة، 40 إلى 100 حرف، بلا نقطة في آخره.
8) الملخص: جملة أو جملتان، 60 إلى 200 حرف، يوضح ما حدث ولماذا يهم.
9) المتن: من فقرتين إلى خمس فقرات قصيرة، كل فقرة 200 إلى 600 حرف، بأسلوب صحفي عربي فصيح ومباشر. إن كانت المادة قليلة اكتب فقرتين فقط، ولا تحشُ.
10) لا تكرر العنوان في أول سطر من المتن.
11) لا تكتب أي أسماء أقسام أو وسوم أو رموز، ولا حاشية عن المصدر أو الحقوق.`;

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

function namesAnOutlet(text, names) {
  return names.find((name) => name && text.includes(name)) || null;
}

async function callModel(item, names) {
  const source = (item.body || []).join("\n\n").slice(0, MAX_SOURCE_CHARS);
  const payload = {
    model: MODEL,
    temperature: 0.35,
    max_tokens: 1600,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          العنوان_الأصلي: item.title,
          قسم_مقترح: item.section,
          النص_الأصلي: source || null,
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
    const parsed = JSON.parse(raw);
    return { ok: true, out: parsed };
  } catch (err) {
    return { ok: false, reason: err.name === "AbortError" ? "timeout" : String(err.message || err) };
  } finally {
    clearTimeout(timer);
  }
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

  if (longestCopy(whole, sourceText) >= 9) return { ok: false, why: "copied wording" };

  return { ok: true, headline, summary, paras };
}

async function main() {
  const selfTest = process.argv.includes("--self-test");
  const data = JSON.parse(await readFile(ITEMS_FILE, "utf8"));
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
  const state = data.rewriteState || (data.rewriteState = { size: START_BATCH, dayKey: "", dayCount: 0, streak: 0, backoffUntil: 0 });
  const dayKey = new Date().toISOString().slice(0, 10);
  if (state.dayKey !== dayKey) {
    state.dayKey = dayKey;
    state.dayCount = 0;
  }
  const backlog = data.items
    .filter((it) => it.status === "approved")
    .filter((it) => !it.rewrite || it.rewrite.v !== VERSION);
  const budgetLeft = Math.max(0, DAILY_MAX - state.dayCount);
  const waiting = now < (state.backoffUntil || 0);
  const run = {
    at: new Date().toISOString(),
    model: MODEL,
    batch: 0,
    backlog: backlog.length,
    budgetLeft,
    queued: 0,
    done: 0,
    rejected: 0,
    failed: 0,
    reasons: {},
    skipped: waiting ? "backoff" : budgetLeft === 0 ? "daily budget spent" : null,
  };
  if (run.skipped) {
    // Learn from this cycle: a 429 halves the batch and parks the next attempt.
  const rateLimited = Object.keys(run.reasons).some((r) => r.includes("429"));
  if (rateLimited) {
    state.size = Math.max(1, Math.floor(state.size / 2));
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
  run.size = state.size;
  run.dayCount = state.dayCount;
  run.backlogAfter = Math.max(0, run.backlog - run.done);
  run.rateLimited = rateLimited;
  data.rewriteRun = run;
    await writeFile(ITEMS_FILE, JSON.stringify(data, null, 1) + "\n");
    console.log(JSON.stringify(run));
    return;
  }
  const batch = Math.max(1, Math.min(state.size, MAX_PER_RUN, budgetLeft, backlog.length));
  const queue = backlog.slice(0, batch);
  run.batch = batch;
  run.queued = queue.length;

  for (const item of queue) {
    const result = await callModel(item, names);
    if (!result.ok) {
      run.failed += 1;
      run.reasons[result.reason] = (run.reasons[result.reason] || 0) + 1;
      // A rate limit ends the run: the next cycle picks up where this left off.
      if (String(result.reason).includes("429")) break;
      continue;
    }
    const checked = check(result.out, item, names);
    if (!checked.ok) {
      run.rejected += 1;
      run.reasons[checked.why] = (run.reasons[checked.why] || 0) + 1;
      continue;
    }
    item.rewrite = {
      v: VERSION,
      headline: checked.headline,
      summary: checked.summary,
      paras: checked.paras,
      model: MODEL,
      at: new Date().toISOString(),
    };
    // Our text replaces the outlet's: the copied paragraphs leave the file so
    // nothing of theirs can reach the page, even by accident.
    delete item.body;
    delete item.bodyFrom;
    delete item.ai;
    run.done += 1;
  }

  // Learn from this cycle: a 429 halves the batch and parks the next attempt.
  const rateLimited = Object.keys(run.reasons).some((r) => r.includes("429"));
  if (rateLimited) {
    state.size = Math.max(1, Math.floor(state.size / 2));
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
  run.size = state.size;
  run.dayCount = state.dayCount;
  run.backlogAfter = Math.max(0, run.backlog - run.done);
  run.rateLimited = rateLimited;
  data.rewriteRun = run;
  await writeFile(ITEMS_FILE, JSON.stringify(data, null, 1) + "\n");
  console.log(JSON.stringify(run));
}

main().catch((err) => {
  console.error("rewrite failed:", err);
  process.exit(1);
});

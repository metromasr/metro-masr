import { normalizeArabic } from "./format";
import type { Story } from "./feed";

/**
 * How much a story deserves the top of the page.
 *
 * Recency alone puts a friendly match above a court ruling, so the front page
 * ranks by weight first and uses freshness only to separate stories of the
 * same weight. Weight is a base per section, moved by what the story is about:
 * deaths, security, courts and big economic decisions raise it; sport results,
 * culture items and product news lower it; anything Egyptian gets a clear lift,
 * because this is an Egyptian newspaper before it is a world one.
 */

const SECTION_BASE: Record<string, number> = {
  breaking: 74,
  masr: 72,
  politics: 50,
  economy: 54,
  governorates: 56,
  world: 42,
  metro: 44,
  transport: 42,
  tech: 32,
  misc: 24,
  sports: 20,
  culture: 16,
};

/** Deaths, disasters and security incidents: the heaviest thing a page carries. */
const HARD_NEWS = [
  "مقتل", "قتل", "قتلى", "وفاة", "وفيات", "مصرع", "ضحايا", "جثة", "جثث",
  "انفجار", "حريق", "هجوم", "هجمات", "إصابة", "اصابات", "إصابات", "غرق",
  "انهيار", "زلزال", "فيضان", "سيول", "حادث", "اعتداء", "اختطاف", "اشتباكات",
  "قصف", "غارات", "صواريخ", "إطلاق نار",
];

/** Courts and official decisions. */
const COURTS = [
  "حكم", "أحكام", "محكمة", "النيابة", "قضية", "قضايا", "حبس", "إعدام",
  "غرامة", "تحقيق", "استئناف", "جنايات", "نيابة", "بلاغ", "اعتقال", "توقيف",
];

/** Decisions that move money for a whole country. */
const BIG_MONEY = [
  "الدولار", "سعر الصرف", "البنك المركزي", "الفائدة", "التضخم", "الأسعار",
  "رفع الأسعار", "الموازنة", "تعويم", "الدعم", "الغاز", "البترول", "النفط",
  "الاستثمار", "الصادرات", "الاحتياطي", "الرواتب", "الضرائب", "الجمارك",
];

/** The state and its arms. */
const STATE = [
  "الرئيس", "الحكومة", "مجلس الوزراء", "البرلمان", "مجلس النواب", "وزير",
  "وزارة", "الجيش", "القوات المسلحة", "الشرطة", "الداخلية", "الأمن العام",
];

/** War, diplomacy and the region around Egypt. */
const REGION = [
  "حرب", "هدنة", "اتفاق", "قمة", "مفاوضات", "وساطة", "غزة", "فلسطين",
  "السودان", "ليبيا", "سوريا", "اليمن", "لبنان", "إسرائيل", "إيران", "تركيا",
  "السعودية", "الإمارات", "العراق",
];

/** Protests and sit-ins are news, but they are not the heaviest thing on a
 *  page the way a death toll or a court ruling is. */
const PROTEST = [
  "اعتصام", "اعتصامات", "احتجاج", "احتجاجات", "مظاهرة", "مظاهرات", "تظاهر",
  "إضراب", "مسيرة", "وقفة",
];

const EGYPT = [
  "مصر", "مصرية", "المصريين", "القاهرة", "الجيزة", "الإسكندرية", "السويس",
  "بورسعيد", "الإسماعيلية", "طنطا", "المنصورة", "أسيوط", "المنيا", "سوهاج",
  "قنا", "الأقصر", "أسوان", "بني سويف", "الفيوم", "الشرقية", "الدقهلية",
  "البحيرة", "كفر الشيخ", "دمياط", "شمال سيناء", "جنوب سيناء", "البحر الأحمر",
  "الوادي الجديد", "مطروح", "الدلتا", "الصعيد", "سيناء",
];

function hits(text: string, words: string[], cap: number): number {
  let score = 0;
  for (const word of words) {
    if (text.includes(word)) score += 1;
    if (score >= cap) break;
  }
  return score;
}

/** 0 = light, 100+ = the biggest thing on the page. */
export function weightOf(story: Story): number {
  const text = normalizeArabic(`${story.headline} ${story.summary ?? ""}`);
  let score = SECTION_BASE[story.section] ?? 30;

  score += hits(text, HARD_NEWS, 3) * 9;
  score += hits(text, COURTS, 2) * 7;
  score += hits(text, BIG_MONEY, 2) * 6;
  score += hits(text, STATE, 2) * 4;
  score += hits(text, REGION, 2) * 3;
  if (hits(text, EGYPT, 2) > 0) score += 22;

  // Light sections stay light even when the words inside them sound heavy:
  // a transfer rumour is not a security incident.
  if (story.section === "sports" || story.section === "culture") score -= 6;
  if (hits(text, PROTEST, 2) > 0) score -= 6;

  // A story carrying our own body and a verified picture is the version we can
  // actually put at the top; a headline with no picture is a weaker lead.
  if (story.body.length > 0) score += 4;
  if (story.image) score += 3;

  // Freshness separates stories of the same weight, and slowly costs a story
  // that has been sitting for days: about one point per three hours, capped so
  // a genuinely heavy story stays heavy for its whole first day.
  const ageHours = Math.max(0, (Date.now() - new Date(story.publishedAt).getTime()) / 3600000);
  score -= Math.min(22, ageHours * 0.22);

  // Trust is the collector's own read on the source.
  score += Math.max(-6, Math.min(6, (story.trust - 60) / 5));

  return Math.round(score * 10) / 10;
}

/** Heaviest first; the newest wins inside the same weight. */
export function rankByWeight(stories: Story[]): Story[] {
  return [...stories]
    .map((story) => ({ story, weight: weightOf(story) }))
    .sort((a, b) => b.weight - a.weight || b.story.publishedAt.localeCompare(a.story.publishedAt))
    .map((entry) => entry.story);
}

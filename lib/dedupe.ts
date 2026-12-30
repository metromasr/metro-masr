import { normalizeArabic } from "./format";

/**
 * Two reports of one event should meet here. Words that carry no subject are
 * dropped before comparing, so "سفينة حربية أمريكية تقترب من كوبا" and "واشنطن
 * ترسل سفينة حربية قرب كوبا" are recognised as the same story.
 */
export const STOPWORDS = new Set([
  "في", "من", "على", "عن", "الى", "مع", "بعد", "قبل", "ان", "كان", "كانت",
  "هذا", "هذه", "ذلك", "التي", "الذي", "ما", "لا", "لم", "قد", "كما", "بين",
  "حتى", "كل", "او", "ثم", "هو", "هي", "اي", "عند", "لدى", "ضد", "خلال",
  "دون", "نحو", "حول", "يوم", "اليوم", "امس", "غدا", "الان", "بسبب", "وسط",
  "عدد", "مصادر", "تفاصيل", "جديد", "جديدة", "اخرى", "اخر",
]);

/** The subject words of a text, with articles and filler removed. */
export function substance(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of normalizeArabic(text).split(/[^\p{L}\p{N}]+/u)) {
    let word = raw;
    if (word.length > 3 && word.startsWith("ال")) word = word.slice(2);
    if (word.length < 3 || STOPWORDS.has(word) || STOPWORDS.has(raw)) continue;
    out.add(word);
  }
  return out;
}

/** True when one text's subject words are mostly the other's. */
export function nearDuplicate(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / Math.min(a.size, b.size) >= 0.6;
}

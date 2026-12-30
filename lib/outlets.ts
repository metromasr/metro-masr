import registry from "@/data/outlets.json";

/**
 * Newsroom names we never print. A story whose own wording carries one stays
 * off the site until it is rewritten in our words, so no reader ever sees
 * another outlet credited as the source of a Metro Masr story.
 *
 * A name only counts when it stands as its own word, and the names that are
 * also ordinary Arabic ("العربية", "الوطن", "الشروق") only count when the text
 * names a channel, paper or site. Otherwise "الدول العربية" would be read as
 * an outlet and a real story thrown away.
 */
export const OUTLET_NAMES: string[] = registry.names;

const AMBIGUOUS = new Set([
  "العربية",
  "الشرق الأوسط",
  "النهار",
  "الحدث",
  "الغد",
  "الوطن",
  "الشروق",
  "مصراوي",
  "اليوم",
  "الجزيرة",
  "الشرق",
  "الأهرام",
  "أخبار اليوم",
]);

const NOUNS = ["قناة", "شبكة", "موقع", "صحيفة", "جريدة", "وكالة", "إذاعة", "منصة"];

const isLetter = (ch: string | undefined): boolean =>
  typeof ch === "string" && /[\p{L}\p{N}]/u.test(ch);

function tokenHit(text: string, name: string): boolean {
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

export function namesOutlet(text: string): string | null {
  if (!text) return null;
  for (const name of OUTLET_NAMES) {
    if (!name || name.length < 3) continue;
    if (!tokenHit(text, name)) continue;
    if (AMBIGUOUS.has(name)) {
      const idx = text.indexOf(name);
      const window = text.slice(Math.max(0, idx - 16), idx);
      if (NOUNS.some((noun) => window.includes(noun))) return name;
      if (name === "العربية" && /العربية\s*(نت|\.نت)/u.test(text)) return name;
      continue;
    }
    return name;
  }
  return null;
}

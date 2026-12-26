import { ARTICLES } from "./articles";
import { SECTION_MAP } from "./sections";
import type { Article } from "./types";

const ts = (a: Article) => new Date(a.publishedAt).getTime();

export const byNewest = (a: Article, b: Article) => ts(b) - ts(a);

export function allArticles(): Article[] {
  return [...ARTICLES].sort(byNewest);
}

export function bySection(slug: string): Article[] {
  return allArticles().filter((a) => a.section === slug);
}

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export function featured(limit = 3): Article[] {
  return ARTICLES.filter((a) => a.featured).sort(byNewest).slice(0, limit);
}

export function breakingList(limit = 6): Article[] {
  return ARTICLES.filter((a) => a.breaking).sort(byNewest).slice(0, limit);
}

const MOST_READ_ORDER = [
  "metro-phase-four",
  "ahly-zamalek",
  "data-centers",
  "economy-indicators",
  "cairo-film-festival",
  "electric-train-progress",
];

export function mostRead(limit = 5): Article[] {
  const picked = MOST_READ_ORDER.map(getArticle).filter(Boolean) as Article[];
  const rest = allArticles().filter((a) => !picked.includes(a));
  return [...picked, ...rest].slice(0, limit);
}

export function related(article: Article, limit = 4): Article[] {
  const sameSection = allArticles().filter(
    (a) => a.section === article.section && a.slug !== article.slug
  );
  const byTag = allArticles().filter(
    (a) =>
      a.slug !== article.slug &&
      a.section !== article.section &&
      a.tags.some((t) => article.tags.includes(t))
  );
  return [...sameSection, ...byTag].slice(0, limit);
}

export function latestExcept(excludeSlugs: string[], limit = 6): Article[] {
  return allArticles()
    .filter((a) => !excludeSlugs.includes(a.slug))
    .slice(0, limit);
}

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(input: string | number) {
  return String(input).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Cairo",
  }).format(new Date(iso));
}

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Cairo",
  }).format(new Date(iso));
}

export function relativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${toArabicDigits(Math.max(mins, 1))} دقيقة`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${toArabicDigits(hours)} ساعة`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${toArabicDigits(days)} يوم`;
  return formatDate(iso);
}

function normalize(text: string) {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .toLowerCase()
    .trim();
}

export function searchArticles(query: string, limit = 30): Article[] {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const scored = allArticles().map((a) => {
    const hay = normalize(
      [a.title, a.titleRed ?? "", a.dek, a.tags.join(" "), SECTION_MAP[a.section]?.label ?? ""].join(" ")
    );
    let score = 0;
    for (const w of words) {
      if (!hay.includes(w)) continue;
      score += 1;
      if (normalize(a.title).includes(w)) score += 3;
      if (a.tags.some((t) => normalize(t).includes(w))) score += 2;
    }
    return { a, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((x, y) => y.score - x.score || ts(y.a) - ts(x.a))
    .slice(0, limit)
    .map((s) => s.a);
}

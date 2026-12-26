// The page layer reads the live newsroom data (lib/feed) and hands it to the
// newspaper components in the shape they expect.
import { allStories, bySection as feedSection, getStory, related as feedRelated, search } from "./feed";
import { sectionLabel } from "./sections";
import { imageFor } from "./images";
import { formatDate, formatShortDate, formatTime, normalizeArabic, toArabicDigits } from "./format";
import type { Story } from "./feed";
import type { Article } from "./types";

export { formatDate, formatShortDate, formatTime, toArabicDigits };

const ts = (iso: string) => new Date(iso).getTime();

function toArticle(story: Story): Article {
  return {
    slug: story.id,
    section: story.section,
    title: story.headline,
    dek: story.summary ?? "",
    author: "مترو مصر",
    publishedAt: story.publishedAt,
    readingMinutes: 1,
    image: story.image,
    standIn: imageFor(story.section),
    imageAlt: story.headline,
    imageCredit: story.imageCredit,
    tags: [],
    body: story.body,
    bodyFrom: story.bodyFrom,
    source: "مترو مصر",
    url: story.url,
  };
}

export const byNewest = (a: Article, b: Article) => ts(b.publishedAt) - ts(a.publishedAt);

export function allArticles(): Article[] {
  return allStories().map(toArticle);
}

export function bySection(slug: string): Article[] {
  return feedSection(slug).map(toArticle);
}

export function getArticle(slug: string): Article | undefined {
  const story = getStory(slug);
  return story ? toArticle(story) : undefined;
}

/** The lead story: the freshest one that carries our own summary. */
export function featured(limit = 3): Article[] {
  const all = allStories();
  const withSummary = all.slice(0, 15).filter((story) => story.summary);
  const picks = [...withSummary, ...all].filter(
    (story, index, list) => list.findIndex((s) => s.id === story.id) === index
  );
  return picks.slice(0, limit).map(toArticle);
}

/**
 * The urgent column always carries the top few stories: anything the collector
 * filed as breaking first, then the newest of everything else, so the column is
 * never empty while the site has news.
 */
export function breakingList(limit = 6, excludeIds: string[] = []): Article[] {
  const skip = new Set(excludeIds);
  const all = allStories().filter((s) => !skip.has(s.id));
  const urgent = all.filter((s) => s.section === "breaking");
  const rest = all.filter((s) => s.section !== "breaking");
  return [...urgent, ...rest].slice(0, limit).map(toArticle);
}

// Words that carry no subject on their own. Dropped before comparing two
// headlines, so two reports of one event meet.
const STOPWORDS = new Set([
  "في", "من", "على", "عن", "الى", "مع", "بعد", "قبل", "ان", "كان", "كانت",
  "هذا", "هذه", "ذلك", "التي", "الذي", "ما", "لا", "لم", "قد", "كما", "بين",
  "حتى", "كل", "او", "ثم", "هو", "هي", "اي", "عند", "لدى", "ضد", "خلال",
  "دون", "نحو", "حول", "يوم", "اليوم", "امس", "غدا", "الان", "بسبب", "وسط",
  "عدد", "مصادر", "تفاصيل", "جديد", "جديدة", "اخرى", "اخر",
]);

/** The subject words of a headline, with articles and filler removed. */
function substance(headline: string): Set<string> {
  const out = new Set<string>();
  for (const raw of normalizeArabic(headline).split(/[^\p{L}\p{N}]+/u)) {
    let word = raw;
    if (word.length > 3 && word.startsWith("ال")) word = word.slice(2);
    if (word.length < 3 || STOPWORDS.has(word) || STOPWORDS.has(raw)) continue;
    out.add(word);
  }
  return out;
}

/** True when one headline's subject words are mostly the other's. */
function nearDuplicate(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / Math.min(a.size, b.size) >= 0.6;
}

/**
 * A strip headline has to fit the bar whole. At phone width that is about 44
 * characters; anything longer is cut at a word boundary and closed with an
 * ellipsis, so the design never slices a word.
 */
function shortForStrip(title: string, limit = 44): string {
  const text = title.replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  const space = cut.lastIndexOf(" ");
  const base = space > 20 ? cut.slice(0, space) : cut;
  return base.replace(/[،,.:؛\s]+$/, "") + "…";
}

/**
 * The urgent strip. Fresh news only: nothing older than two days rides the
 * ticker, because an old story shown as urgent is a lie. Order is importance
 * then recency — a story the collector filed as breaking gets a few hours of
 * weight — and the same story never appears twice, however the headline is
 * worded.
 */
export function stripList(limit = 8): Article[] {
  const now = Date.now();
  const all = allStories();
  const fresh = all.filter((story) => now - ts(story.publishedAt) < 48 * 3600 * 1000);
  // If the wire has gone quiet, take the newest few rather than leave the
  // strip empty; they are still the freshest thing the site has.
  const pool = fresh.length >= 3 ? fresh : all.slice(0, 12);

  const weight = (story: Story) =>
    ts(story.publishedAt) + (story.section === "breaking" ? 6 * 3600 * 1000 : 0);

  const seen: Set<string>[] = [];
  const picked: Story[] = [];
  for (const story of [...pool].sort((a, b) => weight(b) - weight(a))) {
    if (picked.length >= limit) break;
    const shape = substance(story.headline);
    // Two outlets covering one event word the headline differently; the strip
    // carries the event once, so compare what the headline is about rather
    // than the exact words.
    if (seen.some((other) => nearDuplicate(other, shape))) continue;
    seen.push(shape);
    picked.push(story);
  }
  return picked.map((story) => {
    const article = toArticle(story);
    return { ...article, title: shortForStrip(article.title) };
  });
}

/**
 * Ordered by recency: the site has no read analytics, so this is the newest
 * list. Anything already on the page above it is skipped, so one story never
 * fills two blocks on the front.
 */
export function mostRead(limit = 5, excludeIds: string[] = []): Article[] {
  const skip = new Set(excludeIds);
  return allStories()
    .filter((s) => !skip.has(s.id))
    .slice(0, limit)
    .map(toArticle);
}

export function related(article: Article, limit = 4): Article[] {
  const story = getStory(article.slug);
  if (!story) return [];
  return feedRelated(story, limit).map(toArticle);
}

export function latestExcept(excludeSlugs: string[], limit = 6): Article[] {
  const skip = new Set(excludeSlugs);
  return allStories()
    .filter((story) => !skip.has(story.id))
    .slice(0, limit)
    .map(toArticle);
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

export function searchArticles(query: string, limit = 30): Article[] {
  return search(query, limit).map(toArticle);
}

export { normalizeArabic };

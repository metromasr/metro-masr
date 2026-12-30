import fs from "node:fs";
import path from "node:path";
import { SECTION_MAP, isSectionSlug, type SectionSlug } from "./sections";
import { normalizeArabic } from "./format";
import { namesOutlet } from "./outlets";
import { nearDuplicate, substance } from "./dedupe";

/**
 * The site's newsroom data: the headlines the collector stores in
 * public/wire/items.json. Only approved items reach a page; a rejected item
 * stays out even if the collector sees it again.
 */
export type Story = {
  id: string;
  /** Our headline: the editor's wording when it passed the guards, otherwise the source title. */
  headline: string;
  /** The headline exactly as the source published it. */
  sourceTitle: string;
  /** Our one-line summary, only when the guards passed it. */
  summary: string | null;
  /** The full article, one entry per paragraph. */
  body: string[];
  /** Who wrote the body we show. Ours, always. */
  bodyFrom: string;
  /** True when the headline/summary are our wording rather than the source title. */
  edited: boolean;
  url: string;
  source: string;
  sourceId: string;
  section: SectionSlug;
  publishedAt: string;
  trust: number;
  /** The picture generated for this story's own subject, or null when it has none yet. */
  image: string | null;
  imageCredit: string;
};

type RawItem = {
  id?: string;
  title?: string;
  url?: string;
  sourceId?: string;
  sourceName?: string;
  section?: string;
  publishedAt?: string | null;
  discoveredAt?: string;
  trust?: number;
  status?: string;
  image?: string | null;
  imageCredit?: string;
  /** "own-page" only after the picture was matched to this story's own page. */
  imageCheck?: string;
  ai?: { headline?: string; summary?: string; section?: string } | null;
  /** Our own version of the story: headline, summary and body, written in house. */
  rewrite?: { v?: number; headline?: string; summary?: string; paras?: string[] } | null;
};

const FILE = path.join(process.cwd(), "public", "wire", "items.json");

function clean(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function toStory(item: RawItem): Story | null {
  const id = clean(item.id);
  const sourceTitle = clean(item.title);
  const url = clean(item.url);
  if (!id || !sourceTitle || !url) return null;

  const aiHeadline = clean(item.rewrite?.headline) || clean(item.ai?.headline);
  const aiSummary = clean(item.rewrite?.summary) || clean(item.ai?.summary);
  const section = clean(item.section) || clean(item.ai?.section);

  const publishedAt = clean(item.publishedAt) || clean(item.discoveredAt);
  if (!publishedAt) return null;

  return {
    id,
    headline: aiHeadline || sourceTitle,
    sourceTitle,
    summary: aiSummary || null,
    // Only our own paragraphs reach a page. The outlet's text is never shown,
    // even while a story waits in the rewrite queue.
    body: Array.isArray(item.rewrite?.paras)
      ? item.rewrite.paras.map((x) => clean(String(x))).filter(Boolean)
      : [],
    bodyFrom: "مترو مصر",
    edited: Boolean(aiHeadline || aiSummary),
    url,
    source: clean(item.sourceName) || "مصدر",
    sourceId: clean(item.sourceId),
    section: (isSectionSlug(section) ? section : "misc") as SectionSlug,
    publishedAt,
    trust: typeof item.trust === "number" ? item.trust : 0,
    image: (() => {
      // An unverified picture is no picture: a story may go without a photo,
      // never with one that belongs to something else.
      if (item.imageCheck !== "own-page") return null;
      const image = clean(item.image);
      if (!image) return null;
      // the collector stores a repo-relative path; the page needs a root-relative one
      return image.startsWith("/") ? image : `/${image}`;
    })(),
    // The picture belongs to the story. We name no other outlet on the page,
    // so the credit line is neutral; the original story link carries the trail.
    imageCredit: "",
  };
}

function load(): Story[] {
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return [];
  }
  const items: RawItem[] = Array.isArray(raw)
    ? (raw as RawItem[])
    : ((raw as { items?: RawItem[] })?.items ?? []);

  const seen = new Set<string>();
  const stories: Story[] = [];
  for (const item of items) {
    if (item?.status !== "approved") continue;
    const story = toStory(item);
    if (!story || seen.has(story.id)) continue;
    // Nothing we publish names another newsroom. Such a story waits in the
    // rewrite queue and comes back once our own wording carries no name.
    if (namesOutlet(`${story.headline} ${story.summary ?? ""}`)) continue;
    // A page with only a headline on it is not a page. Until our own body is
    // written the story waits in the rewrite queue and appears once it has one.
    if (story.body.length === 0) continue;
    seen.add(story.id);
    stories.push(story);
  }

  const ordered = stories.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  // One event, one page. Two outlets reporting the same thing reach us as two
  // items; the newest wording wins and the rest are dropped, so a reader never
  // meets the same story twice on the front page.
  const kept: Story[] = [];
  const shapes: Set<string>[] = [];
  for (const story of ordered) {
    const shape = substance(`${story.headline} ${story.summary ?? ""}`);
    if (shapes.some((other) => nearDuplicate(shape, other))) continue;
    shapes.push(shape);
    kept.push(story);
  }
  return kept;
}

const STORIES = load();

export function allStories(): Story[] {
  return STORIES;
}

export function storyCount() {
  return STORIES.length;
}

export function getStory(id: string): Story | undefined {
  return STORIES.find((s) => s.id === id);
}

export function bySection(slug: string): Story[] {
  return STORIES.filter((s) => s.section === slug);
}

export function latest(limit: number, excludeIds: string[] = []): Story[] {
  const skip = new Set(excludeIds);
  return STORIES.filter((s) => !skip.has(s.id)).slice(0, limit);
}

/** Sections that actually have something to show, most-filled first. */
export function sectionsWithStories() {
  return Object.values(SECTION_MAP)
    .map((section) => ({ section, stories: bySection(section.slug) }))
    .filter((entry) => entry.stories.length > 0)
    .sort((a, b) => b.stories.length - a.stories.length);
}

export function sectionCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const s of STORIES) counts[s.section] = (counts[s.section] ?? 0) + 1;
  return counts;
}

export function sources() {
  const map = new Map<string, { name: string; id: string; count: number }>();
  for (const s of STORIES) {
    const entry = map.get(s.source) ?? { name: s.source, id: s.sourceId, count: 0 };
    entry.count += 1;
    map.set(s.source, entry);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export function related(story: Story, limit = 4): Story[] {
  const same = STORIES.filter((s) => s.section === story.section && s.id !== story.id);
  const rest = STORIES.filter((s) => s.section !== story.section && s.id !== story.id);
  return [...same, ...rest].slice(0, limit);
}

export function search(query: string, limit = 40): Story[] {
  const q = normalizeArabic(query);
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const scored = STORIES.map((story) => {
    const hay = normalizeArabic(
      [story.headline, story.sourceTitle, story.summary ?? "", story.source].join(" ")
    );
    let score = 0;
    for (const word of words) {
      if (!hay.includes(word)) continue;
      score += 1;
      if (normalizeArabic(story.headline).includes(word)) score += 3;
      if (normalizeArabic(story.source).includes(word)) score += 1;
    }
    return { story, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.story.publishedAt.localeCompare(a.story.publishedAt))
    .slice(0, limit)
    .map((s) => s.story);
}

/** Items that arrived in the last 24 hours: the closest thing we have to "عاجل". */
export function freshStories(hours = 24): Story[] {
  const since = Date.now() - hours * 3600 * 1000;
  return STORIES.filter((s) => new Date(s.publishedAt).getTime() >= since);
}

export function newestStamp(): string | null {
  return STORIES[0]?.publishedAt ?? null;
}

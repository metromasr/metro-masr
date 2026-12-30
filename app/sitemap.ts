import type { MetadataRoute } from "next";

export const dynamic = "force-static";

import { allStories } from "@/lib/feed";
import { SECTIONS } from "@/lib/sections";
import { absolute } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const pages: MetadataRoute.Sitemap = [
    { url: absolute("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: absolute("/metro/"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: absolute("/most-read/"), lastModified: now, changeFrequency: "hourly", priority: 0.7 },
    { url: absolute("/breaking/"), lastModified: now, changeFrequency: "hourly", priority: 0.7 },
    { url: absolute("/about/"), lastModified: now, priority: 0.3 },
    { url: absolute("/privacy/"), lastModified: now, priority: 0.2 },
    { url: absolute("/editorial/"), lastModified: now, priority: 0.3 },
  ];

  const sections: MetadataRoute.Sitemap = SECTIONS.map((s) => ({
    url: absolute(`/section/${s.slug}/`),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  const stories: MetadataRoute.Sitemap = allStories().map((story) => ({
    url: absolute(`/news/${story.id}/`),
    lastModified: new Date(story.publishedAt),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...pages, ...sections, ...stories];
}

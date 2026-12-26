"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import StoryRow from "./StoryRow";
import SearchForm from "./SearchForm";
import { normalizeArabic, toArabicDigits } from "@/lib/format";
import { SECTIONS } from "@/lib/sections";
import type { Story } from "@/lib/feed";

export default function SearchClient({ stories }: { stories: Story[] }) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");

  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [params]);

  const results = useMemo(() => {
    const q = normalizeArabic(query);
    if (!q) return [];
    const words = q.split(/\s+/).filter(Boolean);
    const scored = stories.map((story) => {
      const hay = normalizeArabic(
        [story.headline, story.sourceTitle, story.summary ?? "", story.source].join(" ")
      );
      let score = 0;
      for (const word of words) {
        if (!hay.includes(word)) continue;
        score += 1;
        if (normalizeArabic(story.headline).includes(word)) score += 3;
      }
      return { story, score };
    });
    return scored
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || b.story.publishedAt.localeCompare(a.story.publishedAt))
      .slice(0, 40)
      .map((entry) => entry.story);
  }, [stories, query]);

  return (
    <>
      <SearchForm variant="page" initial={query} />

      <p className="searchinfo">
        {query.trim()
          ? `${toArabicDigits(results.length)} نتيجة عن «${query.trim()}»`
          : "اكتب كلمة للبحث في العناوين والملخصات وأسماء المصادر."}
      </p>

      {query.trim() && results.length === 0 ? (
        <div className="empty">
          لا توجد نتائج مطابقة. جرّب كلمة أقصر، أو تصفح الأقسام:{" "}
          {SECTIONS.slice(0, 6).map((s) => (
            <Link key={s.slug} href={`/section/${s.slug}/`} style={{ marginInlineStart: 6 }}>
              {s.label}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="reslist">
        {results.map((story) => (
          <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
        ))}
      </div>
    </>
  );
}

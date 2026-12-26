"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import SearchForm from "./SearchForm";
import { normalizeArabic, toArabicDigits } from "@/lib/format";
import { sectionLabel, SECTIONS } from "@/lib/sections";
import type { Story } from "@/lib/feed";

export default function SearchClient({ stories }: { stories: Story[] }) {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);

  const results = useMemo(() => {
    const term = normalizeArabic(q);
    if (!term) return [];
    const words = term.split(/\s+/).filter(Boolean);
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
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)
      .map((entry) => entry.story);
  }, [stories, q]);

  return (
    <>
      <SearchForm variant="page" initial={q} />
      <p className="searchinfo">
        {q.trim()
          ? `${toArabicDigits(results.length)} نتيجة عن «${q.trim()}»`
          : "اكتب كلمة للبحث في العناوين والملخصات وأسماء المصادر."}
      </p>

      {q.trim() && results.length === 0 ? (
        <div className="empty">
          لا توجد نتائج مطابقة. جرّب كلمة أقصر، أو تصفح الأقسام:{" "}
          {SECTIONS.slice(0, 6).map((s) => (
            <Link key={s.slug} href={`/section/${s.slug}/`} style={{ color: "var(--ox)", marginInlineStart: 6 }}>
              {s.label}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="reslist">
        {results.map((story) => (
          <Link key={story.id} className="acard slim" href={`/news/${story.id}/`} style={{ textDecoration: "none" }}>
            <div>
              <div className="meta">
                <span className="kick">{sectionLabel(story.section)}</span>
                <span className="dotsep">•</span>
                <span>{story.source}</span>
              </div>
              <h3>{story.headline}</h3>
              {story.summary ? <p>{story.summary}</p> : null}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

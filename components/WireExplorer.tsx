"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import StoryRow from "./StoryRow";
import { normalizeArabic, toArabicDigits } from "@/lib/format";
import { SECTIONS } from "@/lib/sections";
import type { Story } from "@/lib/feed";

export default function WireExplorer({
  stories,
  initialSource = "",
}: {
  stories: Story[];
  initialSource?: string;
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<string>("all");
  const [source, setSource] = useState<string>(initialSource || params.get("source") || "");

  useEffect(() => {
    const fromUrl = params.get("source") || "";
    if (fromUrl) setSource(fromUrl);
  }, [params]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const story of stories) map[story.section] = (map[story.section] ?? 0) + 1;
    return map;
  }, [stories]);

  const chips = SECTIONS.filter((s) => counts[s.slug]).sort((a, b) => counts[b.slug] - counts[a.slug]);

  const results = useMemo(() => {
    const q = normalizeArabic(query);
    return stories.filter((story) => {
      if (section !== "all" && story.section !== section) return false;
      if (source && story.source !== source) return false;
      if (!q) return true;
      const hay = normalizeArabic(
        [story.headline, story.sourceTitle, story.summary ?? "", story.source].join(" ")
      );
      return q.split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
    });
  }, [stories, query, section, source]);

  return (
    <>
      <div className="searchbar">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ابحث في العناوين والمصادر..."
          aria-label="ابحث في العناوين"
        />
      </div>

      <div className="chips" role="group" aria-label="تصفية حسب القسم">
        <button type="button" aria-pressed={section === "all"} onClick={() => setSection("all")}>
          الكل ({toArabicDigits(stories.length)})
        </button>
        {chips.map((s) => (
          <button
            key={s.slug}
            type="button"
            aria-pressed={section === s.slug}
            onClick={() => setSection(s.slug)}
          >
            {s.label} ({toArabicDigits(counts[s.slug])})
          </button>
        ))}
      </div>

      {source ? (
        <p className="searchinfo">
          تعرض عناوين مصدر واحد: <b>{source}</b> —{" "}
          <button
            type="button"
            onClick={() => setSource("")}
            style={{ background: "none", border: 0, color: "var(--ox)", font: "inherit", fontWeight: 700, cursor: "pointer", padding: 0 }}
          >
            عرض كل المصادر
          </button>
        </p>
      ) : null}

      <p className="searchinfo">{toArabicDigits(results.length)} عنوانًا</p>

      <div className="reslist">
        {results.map((story) => (
          <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
        ))}
      </div>

      {results.length === 0 ? (
        <div className="empty">لا توجد عناوين مطابقة. جرّب كلمة أقصر أو اختر قسمًا آخر.</div>
      ) : null}
    </>
  );
}

"use client";

import { useState } from "react";
import ArticleCard from "./ArticleCard";
import type { Article } from "@/lib/types";

export default function SortableList({ articles }: { articles: Article[] }) {
  const [mode, setMode] = useState<"new" | "read">("new");

  const sorted = [...articles].sort((a, b) =>
    mode === "new"
      ? new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      : a.readingMinutes - b.readingMinutes
  );

  return (
    <>
      <div className="tabs" role="group" aria-label="ترتيب الأخبار">
        <button type="button" aria-pressed={mode === "new"} onClick={() => setMode("new")}>
          الأحدث
        </button>
        <button type="button" aria-pressed={mode === "read"} onClick={() => setMode("read")}>
          الأقصر قراءة
        </button>
      </div>
      <div className="cardgrid" style={{ marginTop: 16 }}>
        {sorted.map((a) => (
          <ArticleCard key={a.slug} article={a} />
        ))}
      </div>
    </>
  );
}

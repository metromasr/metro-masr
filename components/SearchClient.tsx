"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import ArticleCard from "./ArticleCard";
import SearchForm from "./SearchForm";
import { searchArticles, toArabicDigits } from "@/lib/queries";
import { SECTIONS } from "@/lib/sections";

export default function SearchClient() {
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const [q, setQ] = useState(initial);

  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);

  const results = useMemo(() => (q.trim() ? searchArticles(q) : []), [q]);

  return (
    <>
      <SearchForm variant="page" initial={q} />
      <p className="searchinfo">
        {q.trim()
          ? `${toArabicDigits(results.length)} نتيجة عن «${q.trim()}»`
          : "اكتب كلمة للبحث في عناوين الأخبار وملخصاتها ووسومها."}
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
        {results.map((a) => (
          <ArticleCard key={a.slug} article={a} variant="slim" />
        ))}
      </div>
    </>
  );
}

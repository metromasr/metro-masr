import Link from "next/link";
import { sectionLabel } from "@/lib/sections";
import { formatDate, formatTime, relativeTime, toArabicDigits } from "@/lib/format";
import type { Article } from "@/lib/types";
import { asset } from "@/lib/asset";

type Variant = "standard" | "big" | "slim";

export default function ArticleCard({
  article,
  variant = "standard",
  showImage = true,
  time = "date",
  showClock = false,
}: {
  article: Article;
  variant?: Variant;
  showImage?: boolean;
  time?: "date" | "relative";
  showClock?: boolean;
}) {
  const base = time === "relative" ? relativeTime(article.publishedAt) : formatDate(article.publishedAt);
  const stamp = showClock ? `${base} — ${formatTime(article.publishedAt)}` : base;

  const picture = showImage ? article.image : null;

  return (
    <Link href={`/news/${article.slug}/`} className={`acard ${variant}${picture ? "" : " noimg"}`}>
      {picture ? (
        <span className="pic">
          <img src={asset(picture)} alt={article.imageAlt} loading="lazy" />
        </span>
      ) : null}
      <div>
        <div className="meta">
          <span className="kick">{sectionLabel(article.section)}</span>
          <span className="dotsep">•</span>
          <span>{stamp}</span>
          <span className="dotsep">•</span>
          <span className="readtime">{toArabicDigits(article.readingMinutes)} د قراءة</span>
        </div>
        <h3>
          {article.title}
          {article.titleRed ? ` ${article.titleRed}` : ""}
        </h3>
        {variant !== "slim" ? <p>{article.dek}</p> : null}
      </div>
    </Link>
  );
}

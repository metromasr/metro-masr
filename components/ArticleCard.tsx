import Link from "next/link";
import { sectionLabel } from "@/lib/sections";
import { formatDate, relativeTime, toArabicDigits } from "@/lib/queries";
import type { Article } from "@/lib/types";
import { asset } from "@/lib/asset";

type Variant = "standard" | "big" | "slim";

export default function ArticleCard({
  article,
  variant = "standard",
  showImage = true,
  time = "date",
}: {
  article: Article;
  variant?: Variant;
  showImage?: boolean;
  time?: "date" | "relative";
}) {
  const stamp = time === "relative" ? relativeTime(article.publishedAt) : formatDate(article.publishedAt);

  return (
    <Link href={`/news/${article.slug}/`} className={`acard ${variant}`}>
      {showImage ? <img src={asset(article.image)} alt={article.imageAlt} loading="lazy" /> : null}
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

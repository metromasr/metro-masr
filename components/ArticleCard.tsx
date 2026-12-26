import Link from "next/link";
import { sectionLabel } from "@/lib/sections";
import { formatDate, relativeTime, toArabicDigits } from "@/lib/format";
import type { Article } from "@/lib/types";
import { asset } from "@/lib/asset";
import { srcSet } from "@/lib/img";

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

  const picture = showImage ? article.image : null;

  return (
    <Link href={`/news/${article.slug}/`} className={`acard ${variant}${picture ? "" : " noimg"}`}>
      {picture ? (
        <span className="pic">
          <img src={asset(picture)} srcSet={srcSet(picture)} sizes="(max-width: 640px) 100vw, 320px" alt={article.imageAlt} loading="lazy" decoding="async" />
          <i>{article.imageCredit || "صورة من الخبر"}</i>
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

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import ShareBar from "@/components/ShareBar";
import { ARTICLES } from "@/lib/articles";
import { formatDate, formatTime, getArticle, mostRead, related, toArabicDigits } from "@/lib/queries";
import { sectionLabel } from "@/lib/sections";
import { absolute } from "@/lib/site";
import { asset } from "@/lib/asset";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) return {};
  const title = `${a.title} ${a.titleRed ?? ""}`.trim();
  return {
    title: `${title} | مترو مصر`,
    description: a.dek,
    alternates: { canonical: absolute(`/news/${a.slug}/`) },
    openGraph: {
      type: "article",
      title,
      description: a.dek,
      images: [{ url: a.image }],
      publishedTime: a.publishedAt,
      section: sectionLabel(a.section),
    },
    twitter: { card: "summary_large_image", title, description: a.dek, images: [a.image] },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const title = `${article.title} ${article.titleRed ?? ""}`.trim();
  const url = absolute(`/news/${article.slug}/`);
  const side = mostRead(4).filter((a) => a.slug !== article.slug).slice(0, 3);
  const more = related(article, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: title,
    description: article.dek,
    image: [absolute(article.image)],
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    inLanguage: "ar",
    author: { "@type": "Person", name: article.author },
    publisher: { "@type": "Organization", name: "مترو مصر" },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    articleSection: sectionLabel(article.section),
    keywords: article.tags.join(", "),
  };

  return (
    <Chrome>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="wrap">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span>/</span>
          <Link href={`/section/${article.section}/`}>{sectionLabel(article.section)}</Link>
          <span>/</span>
          <span style={{ color: "var(--soft)" }}>{title}</span>
        </nav>

        <div className="articlewrap">
          <article className="article">
            <div className="kick" style={{ display: "inline-block" }}>{sectionLabel(article.section)}</div>
            <h1>
              {article.title} {article.titleRed ? <span className="red">{article.titleRed}</span> : null}
            </h1>
            <p className="standfirst">{article.dek}</p>

            <div className="byline">
              <span>بقلم <b>{article.author}</b></span>
              <span className="dotsep">•</span>
              <span>{formatDate(article.publishedAt)} — {formatTime(article.publishedAt)}</span>
              <span className="dotsep">•</span>
              <span>{toArabicDigits(article.readingMinutes)} دقائق قراءة</span>
              <span className="dotsep">•</span>
              <span style={{ color: "var(--ox)" }}>محتوى تجريبي</span>
            </div>

            <figure className="hero">
              <img src={asset(article.image)} alt={article.imageAlt} />
              <figcaption>{article.imageCredit}</figcaption>
            </figure>

            <div className="prose">
              {article.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            <div className="tags">
              {article.tags.map((t) => (
                <Link key={t} href={`/search/?q=${encodeURIComponent(t)}`}>#{t}</Link>
              ))}
            </div>

            <ShareBar url={url} title={title} />
          </article>

          <aside>
            <div className="aside-card">
              <h3>الأكثر قراءة</h3>
              {side.map((a) => (
                <ArticleCard key={a.slug} article={a} variant="slim" />
              ))}
            </div>
            <div className="aside-card">
              <h3>أقسام</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <Link href={`/section/${article.section}/`} style={{ fontSize: 12, color: "var(--ox)", fontWeight: 700 }}>
                  كل أخبار {sectionLabel(article.section)} ←
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {more.length ? (
          <div style={{ paddingBottom: 28 }}>
            <div className="pagehead" style={{ borderBottomWidth: 1 }}>
              <h1 style={{ fontSize: 20 }}>اقرأ أيضًا</h1>
            </div>
            <div className="cardgrid">
              {more.map((a) => (
                <ArticleCard key={a.slug} article={a} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Chrome>
  );
}

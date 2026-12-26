import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import ShareBar from "@/components/ShareBar";
import { allArticles, formatDate, formatTime, getArticle, mostRead, related } from "@/lib/queries";
import { sectionLabel } from "@/lib/sections";
import { absolute } from "@/lib/site";
import { asset } from "@/lib/asset";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allArticles().map((a) => ({ slug: a.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) return {};
  const description = a.dek || `${a.title} — ${a.source}، ${formatDate(a.publishedAt)}.`;
  return {
    title: `${a.title} | مترو مصر`,
    description,
    alternates: { canonical: absolute(`/news/${a.slug}/`) },
    robots: a.dek ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "article",
      title: a.title,
      description,
      images: [{ url: absolute(a.image ?? "/og.jpg") }],
      publishedTime: a.publishedAt,
      section: sectionLabel(a.section),
    },
    twitter: { card: "summary", title: a.title, description },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const url = absolute(`/news/${article.slug}/`);
  const side = mostRead(4).filter((a) => a.slug !== article.slug).slice(0, 3);
  const more = related(article, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.dek || article.title,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    inLanguage: "ar",
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    isBasedOn: article.url,
    articleSection: sectionLabel(article.section),
    ...(article.image ? { image: [absolute(article.image)] } : {}),
    publisher: { "@type": "Organization", name: "مترو مصر", url: "https://metromasr.github.io/metro-masr/preview" },
  };

  return (
    <Chrome>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="wrap">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span>/</span>
          <Link href={`/section/${article.section}/`}>{sectionLabel(article.section)}</Link>
        </nav>

        <div className="articlewrap">
          <article className="article">
            <div className="kick" style={{ display: "inline-block" }}>{sectionLabel(article.section)}</div>
            <h1>{article.title}</h1>

            <div className="byline">
              <span>
                المصدر:{" "}
                <a className="srclink" href={article.url} target="_blank" rel="noopener noreferrer nofollow">
                  {article.source}
                </a>
              </span>
              <span className="dotsep">•</span>
              <span>{formatDate(article.publishedAt)} — {formatTime(article.publishedAt)}</span>
            </div>

            {article.image ? (
              <figure className="hero">
                <img src={asset(article.image)} alt={article.imageAlt} />
                <figcaption>{article.imageCredit}</figcaption>
              </figure>
            ) : null}

            <div
              style={{
                margin: "18px 0 0",
                border: "1px solid var(--line)",
                borderInlineStart: "4px solid var(--ox)",
                background: "rgba(255,255,255,.34)",
                padding: "12px 14px",
                fontSize: 13,
                lineHeight: 1.9,
                color: "var(--soft)",
              }}
            >
              {article.body.length && article.bodyFrom ? (
                <>
                  النص الكامل أدناه منشور لدى{" "}
                  <b style={{ color: "var(--ink)" }}>{article.bodyFrom}</b>، وننقله هنا مع رابط إلى
                  صفحته الأصلية.
                </>
              ) : article.body.length ? (
                <>
                  النص أدناه من كتابة <b style={{ color: "var(--ink)" }}>مترو مصر</b> اعتمادًا على
                  تقارير <b style={{ color: "var(--ink)" }}>{article.source}</b> ومصادر أخرى، مع رابط
                  إلى صفحة المصدر الأصلية.
                </>
              ) : (
                <>
                  هذا العنوان منشور لدى <b style={{ color: "var(--ink)" }}>{article.source}</b>. نعرضه
                  هنا مع رابط مباشر إلى صفحته الأصلية، ولا نعيد نشر نص الخبر.
                </>
              )}
            </div>

            {article.body.length ? (
              <div className="prose">
                {article.body.map((para, i) => (
                  <p key={i} style={i === 0 ? { fontSize: 18, lineHeight: 2 } : undefined}>
                    {para}
                  </p>
                ))}
              </div>
            ) : article.dek ? (
              <div className="prose">
                <p style={{ fontSize: 17, lineHeight: 2 }}>{article.dek}</p>
              </div>
            ) : null}

            <ShareBar url={url} title={article.title} />
          </article>

          <aside>
            <div className="aside-card">
              <h3>أحدث الأخبار</h3>
              {side.map((a) => (
                <ArticleCard key={a.slug} article={a} variant="slim" />
              ))}
            </div>
            <div className="aside-card">
              <h3>أقسام</h3>
              <Link href={`/section/${article.section}/`} style={{ fontSize: 12, color: "var(--ox)", fontWeight: 700 }}>
                كل أخبار {sectionLabel(article.section)} ←
              </Link>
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

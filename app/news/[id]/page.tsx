import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Chrome from "@/components/Chrome";
import ShareBar from "@/components/ShareBar";
import StoryRow from "@/components/StoryRow";
import { RailAbout, RailLatest } from "@/components/Rail";
import { allStories, getStory, related } from "@/lib/feed";
import { sectionLabel } from "@/lib/sections";
import { formatDate, formatTime } from "@/lib/format";
import { absolute } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return allStories().map((story) => ({ id: story.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const story = getStory(id);
  if (!story) return {};
  const description =
    story.summary ?? `${story.headline} — ${story.source}، ${formatDate(story.publishedAt)}.`;
  return {
    title: `${story.headline} | مترو مصر`,
    description,
    alternates: { canonical: absolute(`/news/${story.id}/`) },
    robots: story.summary ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "article",
      title: story.headline,
      description,
      publishedTime: story.publishedAt,
      section: sectionLabel(story.section),
      siteName: "مترو مصر",
    },
    twitter: { card: "summary", title: story.headline, description },
  };
}

export default async function StoryPage({ params }: Props) {
  const { id } = await params;
  const story = getStory(id);
  if (!story) notFound();

  const url = absolute(`/news/${story.id}/`);
  const more = related(story, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: story.headline,
    url,
    inLanguage: "ar",
    datePublished: story.publishedAt,
    isBasedOn: story.url,
    publisher: { "@type": "Organization", name: "مترو مصر" },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
  };

  return (
    <Chrome>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <Link href={`/section/${story.section}/`}>{sectionLabel(story.section)}</Link>
        </nav>

        <div className="articlewrap">
          <article className="article" style={{ paddingTop: 8 }}>
            <h1>{story.headline}</h1>

            <div className="stamp">
              <span>{formatDate(story.publishedAt)}</span>
              <span>·</span>
              <span>{formatTime(story.publishedAt)} بتوقيت القاهرة</span>
              <span>·</span>
              <span>المصدر: {story.source}</span>
            </div>

            <div className="sourceblock">
              <span className="srcname">{story.source}</span>
              <p>
                هذا العنوان منشور لدى {story.source}. نعرضه هنا مع رابط مباشر إلى صفحته الأصلية، ولا
                نعيد نشر نص الخبر.
              </p>
            </div>

            {story.summary ? <p className="summary">{story.summary}</p> : null}

            {story.edited && story.sourceTitle !== story.headline ? (
              <p className="origtitle">
                <b>العنوان كما نشره المصدر:</b> {story.sourceTitle}
              </p>
            ) : null}

            <a className="gotobtn" href={story.url} target="_blank" rel="noopener noreferrer nofollow">
              اقرأ الخبر كاملاً في {story.source} ↗
            </a>

            <ShareBar url={url} title={story.headline} />

            {more.length ? (
              <>
                <div className="shead">
                  <h2>اقرأ أيضًا</h2>
                </div>
                <div className="feed">
                  {more.map((item) => (
                    <StoryRow key={item.id} story={item} showSummary={false} />
                  ))}
                </div>
              </>
            ) : null}
          </article>

          <aside className="rail" style={{ marginTop: 14 }}>
            <RailLatest />
            <RailAbout />
          </aside>
        </div>
      </div>
    </Chrome>
  );
}

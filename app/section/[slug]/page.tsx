import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import SortableList from "@/components/SortableList";
import WireFeed from "@/components/WireFeed";
import { SECTIONS } from "@/lib/sections";
import { bySection, mostRead, toArabicDigits } from "@/lib/queries";
import { absolute } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ slug: s.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const section = SECTIONS.find((s) => s.slug === slug);
  if (!section) return {};
  return {
    title: `${section.label} | مترو مصر`,
    description: section.description,
    // the breaking section has its own designed front at /breaking/
    alternates: { canonical: absolute(section.slug === "breaking" ? "/breaking/" : `/section/${section.slug}/`) },
    openGraph: {
      title: `${section.label} | مترو مصر`,
      description: section.description,
      images: [{ url: absolute("/og.jpg") }],
    },
  };
}

export default async function SectionPage({ params }: Props) {
  const { slug } = await params;
  const section = SECTIONS.find((s) => s.slug === slug);
  if (!section) notFound();

  // The urgent page is never empty: with nothing flagged it carries the newest
  // stories, which is what a reader opening it expects to find.
  const own = bySection(slug);
  const articles = slug === "breaking" && own.length === 0 ? mostRead(20) : own;
  const [lead, ...rest] = articles;
  // The urgent page keeps its red head only while it really carries flagged
  // news; otherwise it is a plain "latest" page and says so.
  const flagged = slug === "breaking" ? articles.filter((a) => a.section === "breaking").length : 1;
  const headPlain = slug === "breaking" && flagged === 0;
  const headLabel = headPlain ? "آخر الأخبار" : section.label;
  const headDesc = headPlain ? "لا توجد أخبار عاجلة في هذه اللحظة — هذه أبرز الأخبار الأخيرة، الأحدث أولًا." : section.description;

  return (
    <Chrome>
      <div className="wrap">
        <div className={`pagehead${headPlain ? " plain" : ""}`}>
          <div>
            <h1>{headLabel}</h1>
            <p>{headDesc}</p>
          </div>
          <span className="count">{toArabicDigits(articles.length)} خبرًا</span>
        </div>

        {articles.length === 0 ? (
          <p className="empty">لا توجد أخبار منشورة في هذا القسم بعد.</p>
        ) : (
          <>
            <div className="cardgrid two" style={{ marginBottom: 22 }}>
              <ArticleCard article={lead} variant="big" />
              <div>
                {rest.slice(0, 4).map((a) => (
                  <ArticleCard key={a.slug} article={a} variant="slim" />
                ))}
              </div>
            </div>

            {rest.length > 4 ? (
              <>
                <div className="pagehead" style={{ borderBottomWidth: 1, marginTop: 10 }}>
                  <h1 style={{ fontSize: 20 }}>كل أخبار {section.label}</h1>
                </div>
                <SortableList articles={rest.slice(4)} />
              </>
            ) : null}
          </>
        )}
        <WireFeed
          slug={section.slug}
          limit={8}
          exclude={articles.slice(0, 10).map((a) => a.slug)}
          heading={`المزيد من ${section.label}`}
        />
        <div style={{ height: 26 }} />
      </div>
    </Chrome>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import SortableList from "@/components/SortableList";
import WireFeed from "@/components/WireFeed";
import { SECTIONS } from "@/lib/sections";
import { allArticles, byNewest, bySection, toArabicDigits } from "@/lib/queries";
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
    alternates: { canonical: absolute(`/section/${section.slug}/`) },
    openGraph: { title: `${section.label} | مترو مصر`, description: section.description },
  };
}

export default async function SectionPage({ params }: Props) {
  const { slug } = await params;
  const section = SECTIONS.find((s) => s.slug === slug);
  if (!section) notFound();

  // "عاجل" is the newest news, not a separate pile of items, so its front can
  // never be empty while the site has stories at all.
  const articles = slug === "breaking" ? allArticles().sort(byNewest) : bySection(slug);
  const [lead, ...rest] = articles;

  return (
    <Chrome>
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>{section.label}</h1>
            <p>{section.description}</p>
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
        <WireFeed slug={section.slug} limit={8} heading={`آخر أخبار ${section.label} من المصادر`} />
        <div style={{ height: 26 }} />
      </div>
    </Chrome>
  );
}

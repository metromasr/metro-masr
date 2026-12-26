import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Chrome from "@/components/Chrome";
import LeadStory from "@/components/LeadStory";
import StoryRow from "@/components/StoryRow";
import { RailAbout, RailLatest, RailSections } from "@/components/Rail";
import { SECTIONS, SECTION_MAP, sectionLabel } from "@/lib/sections";
import { bySection, freshStories, latest } from "@/lib/feed";
import { toArabicDigits } from "@/lib/format";
import { absolute } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ slug: s.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const section = SECTION_MAP[slug];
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
  const section = SECTION_MAP[slug];
  if (!section) notFound();

  const isBreaking = section.slug === "breaking";
  const fresh = isBreaking ? freshStories(48) : [];
  const stories = isBreaking ? fresh : bySection(section.slug);
  const [lead, ...rest] = stories;

  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>{section.label}</span>
        </nav>

        <div className="pagehead">
          <div>
            <div className="phline">
              <h1>{section.label}</h1>
              <span className="count">{toArabicDigits(stories.length)} عنوانًا</span>
            </div>
            <p>{section.description}</p>
          </div>
        </div>

        <div className="grid" style={{ paddingTop: 4 }}>
          <div className="main">
            {stories.length === 0 ? (
              <>
                <div className="empty" style={{ paddingTop: 18 }}>
                  {isBreaking
                    ? "لا توجد أخبار عاجلة في الساعات الأخيرة. هذه أحدث العناوين التي وصلت:"
                    : `لم يصل إلى هذا القسم خبر بعد. نتابع المصادر وننشر أول ما يصل.`}
                </div>
                <div className="feed">
                  {latest(10).map((story) => (
                    <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
                  ))}
                </div>
              </>
            ) : (
              <>
                {lead ? <LeadStory story={lead} showKicker={false} /> : null}
                <div className="feed">
                  {rest.map((story) => (
                    <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
                  ))}
                </div>
              </>
            )}

            {isBreaking && stories.length > 0 ? (
              <p className="disclaimer">
                صفحة العاجل تعرض ما وصل من المصادر خلال آخر ٤٨ ساعة. لكل خبر رابط إلى مصدره الأصلي،
                والحقوق محفوظة لموقع المصدر.
              </p>
            ) : null}

            <div className="shead">
              <h2>أقسام أخرى</h2>
              <Link href="/wire/">كل العناوين من المصادر ←</Link>
            </div>
            <div className="chipgrid">
              {SECTIONS.filter((s) => s.slug !== section.slug).map((s) => {
                const count = bySection(s.slug).length;
                return (
                  <Link key={s.slug} href={`/section/${s.slug}/`} className={count ? "" : "dim"}>
                    <span>{s.label}</span>
                    {count ? <b>{toArabicDigits(count)}</b> : null}
                  </Link>
                );
              })}
            </div>
            <div style={{ height: 26 }} />
          </div>

          <aside className="rail">
            <RailLatest />
            <RailSections active={section.slug} />
            <RailAbout />
          </aside>
        </div>
      </div>
    </Chrome>
  );
}

import Link from "next/link";
import Chrome from "@/components/Chrome";
import LeadStory from "@/components/LeadStory";
import StoryRow from "@/components/StoryRow";
import { RailAbout, RailBreaking, RailLatest, RailSources } from "@/components/Rail";
import { allStories, bySection, latest, sectionsWithStories } from "@/lib/feed";
import { SECTIONS } from "@/lib/sections";
import { toArabicDigits } from "@/lib/format";

export default function HomePage() {
  const all = allStories();

  // The lead is the freshest story that carries our own summary, so the top of
  // the page reads like a story and not like a bare headline.
  const lead = all.slice(0, 12).find((story) => story.summary) ?? all[0];
  const feed = lead ? latest(10, [lead.id]) : [];

  // Nothing appears twice on the page: section blocks skip what the lead and
  // the latest list already showed.
  const shown = new Set([lead?.id, ...feed.map((story) => story.id)].filter(Boolean) as string[]);
  const blocks = lead
    ? sectionsWithStories()
        .filter((entry) => entry.section.slug !== lead.section)
        .map((entry) => ({ ...entry, stories: entry.stories.filter((story) => !shown.has(story.id)) }))
        .filter((entry) => entry.stories.length > 0)
        .slice(0, 4)
    : [];

  return (
    <Chrome>
      <div className="wrap home" id="main">
        {all.length === 0 ? (
          <div className="empty">
            لا توجد أخبار منشورة الآن. يعود الموقع للتحديث تلقائيًا خلال دقائق.
          </div>
        ) : null}

        <div className="grid">
          <div className="main">
            {lead ? <LeadStory story={lead} /> : null}

            {feed.length ? (
              <>
                <div className="shead">
                  <h2>
                    أحدث <span>الأخبار</span>
                  </h2>
                  <Link href="/most-read/">كل الأخبار ←</Link>
                </div>
                <div className="feed">
                  {feed.map((story) => (
                    <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
                  ))}
                </div>
              </>
            ) : null}

            {blocks.map(({ section, stories }) => (
              <section key={section.slug}>
                <div className="shead">
                  <h2>{section.label}</h2>
                  <Link href={`/section/${section.slug}/`}>المزيد ←</Link>
                </div>
                <div className="feed">
                  {stories.slice(0, 3).map((story) => (
                    <StoryRow
                      key={story.id}
                      story={story}
                      showSummary={Boolean(story.summary)}
                      showKicker={false}
                    />
                  ))}
                </div>
              </section>
            ))}

            <div className="shead">
              <h2>تصفح الأقسام</h2>
            </div>
            <div className="chipgrid">
              {SECTIONS.map((section) => {
                const count = bySection(section.slug).length;
                return (
                  <Link key={section.slug} href={`/section/${section.slug}/`} className={count ? "" : "dim"}>
                    <span>{section.label}</span>
                    {count ? <b>{toArabicDigits(count)}</b> : null}
                  </Link>
                );
              })}
            </div>
          </div>

          <aside className="rail">
            <RailBreaking />
            <RailLatest />
            <RailSources />
            <RailAbout />
          </aside>
        </div>
      </div>
    </Chrome>
  );
}

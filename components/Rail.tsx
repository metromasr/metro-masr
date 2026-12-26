import Link from "next/link";
import { Bolt, Chart, Layers } from "./icons";
import { bySection, freshStories, latest, sources, storyCount } from "@/lib/feed";
import { SECTIONS, sectionLabel } from "@/lib/sections";
import { formatTime, toArabicDigits } from "@/lib/format";

/** Right-hand rail: what just came in, who we cite, and what the site is. */

export function RailLatest() {
  const items = latest(6);
  return (
    <section className="railbox">
      <div className="rh">
        <Link href="/most-read/">أحدث الأخبار</Link>
        <span className="ic"><Chart size={14} /></span>
      </div>
      <ol>
        {items.map((story, i) => (
          <li key={story.id}>
            <Link href={`/news/${story.id}/`}>
              <span className="num">{toArabicDigits(i + 1)}</span>
              <span>
                <h4>{story.headline}</h4>
                <span className="sub">{story.source}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function RailBreaking() {
  const fresh = freshStories(24).slice(0, 5);
  const fallback = latest(4);
  const items = fresh.length ? fresh : fallback;

  return (
    <section className="railbox">
      <div className="rh">
        <Link href="/section/breaking/">{fresh.length ? "عاجل الآن" : "آخر ما وصل"}</Link>
        <span className="ic"><Bolt size={13} /></span>
      </div>
      <ol>
        {items.map((story) => (
          <li key={story.id}>
            <Link href={`/news/${story.id}/`}>
              <span className="num">•</span>
              <span>
                <h4>{story.headline}</h4>
                <span className="sub">
                  {formatTime(story.publishedAt)} · {sectionLabel(story.section)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function RailSources() {
  const feeds = sources();
  return (
    <section className="railbox">
      <div className="rh">
        <span>مصادر الأخبار</span>
        <span className="ic"><Layers size={14} /></span>
      </div>
      <div className="body">
        <p>
          نعرض عناوين من {toArabicDigits(feeds.length)} مصادر، ولكل خبر رابط إلى صفحته الأصلية.
        </p>
        <ol>
          {feeds.map((feed) => (
            <li key={feed.name}>
              <Link href={`/wire/?source=${encodeURIComponent(feed.name)}`}>
                <span className="num">·</span>
                <span>
                  <h4>{feed.name}</h4>
                  <span className="sub">{toArabicDigits(feed.count)} عنوانًا</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link className="cta ghost" href="/wire/">كل العناوين من المصادر</Link>
      </div>
    </section>
  );
}

export function RailAbout() {
  return (
    <section className="railbox">
      <div className="rh">
        <Link href="/about/">عن مترو مصر</Link>
        <span className="ic">؟</span>
      </div>
      <div className="body">
        <p>
          صحيفة إلكترونية مصرية، تعنى بأخبار مصر والعالم، وبملف النقل ومترو الأنفاق. ننشر العناوين مع
          مصدرها، ولا ننشر نص أي خبر من موقع آخر.
        </p>
        <Link className="cta ghost" href="/editorial/">سياسة النشر والتصحيح</Link>
      </div>
    </section>
  );
}

export function RailSections({ active }: { active?: string }) {
  const items = SECTIONS.filter((s) => s.slug !== active)
    .map((s) => ({ section: s, count: bySection(s.slug).length }))
    .filter((entry) => entry.count > 0);

  return (
    <section className="railbox">
      <div className="rh">
        <span>أقسام الموقع</span>
        <span className="ic">{toArabicDigits(storyCount())}</span>
      </div>
      <ol>
        {items.map(({ section, count }) => (
          <li key={section.slug}>
            <Link href={`/section/${section.slug}/`}>
              <span className="num">·</span>
              <span>
                <h4>{section.label}</h4>
                <span className="sub">{toArabicDigits(count)} عنوانًا</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

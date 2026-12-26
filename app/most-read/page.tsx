import type { Metadata } from "next";
import Link from "next/link";
import Chrome from "@/components/Chrome";
import StoryRow from "@/components/StoryRow";
import { RailAbout, RailSections } from "@/components/Rail";
import { allStories } from "@/lib/feed";
import { toArabicDigits } from "@/lib/format";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "أحدث الأخبار | مترو مصر",
  description: "كل الأخبار المنشورة على مترو مصر، مرتبة من الأحدث إلى الأقدم.",
  alternates: { canonical: absolute("/most-read/") },
};

export default function LatestPage() {
  const stories = allStories();

  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>أحدث الأخبار</span>
        </nav>

        <div className="pagehead">
          <div>
            <div className="phline">
              <h1>أحدث الأخبار</h1>
              <span className="count">{toArabicDigits(stories.length)} عنوانًا</span>
            </div>
            <p>كل ما نشره الموقع، من الأحدث إلى الأقدم، مع مصدر كل خبر ورابطه.</p>
          </div>
        </div>

        <div className="grid" style={{ paddingTop: 4 }}>
          <div className="main">
            <div className="feed">
              {stories.map((story) => (
                <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
              ))}
            </div>
            <div style={{ height: 26 }} />
          </div>
          <aside className="rail">
            <RailSections />
            <RailAbout />
          </aside>
        </div>
      </div>
    </Chrome>
  );
}

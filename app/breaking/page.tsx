import type { Metadata } from "next";
import Link from "next/link";
import Chrome from "@/components/Chrome";
import StoryRow from "@/components/StoryRow";
import { RailAbout, RailLatest } from "@/components/Rail";
import { freshStories, latest } from "@/lib/feed";
import { formatTime, toArabicDigits } from "@/lib/format";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "أخبار عاجلة | مترو مصر",
  description: "آخر ما وصل إلى مترو مصر من المصادر خلال الساعات الأخيرة.",
  alternates: { canonical: absolute("/breaking/") },
};

export default function BreakingPage() {
  const fresh = freshStories(48);
  const items = fresh.length ? fresh : latest(12);

  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>أخبار عاجلة</span>
        </nav>

        <div className="pagehead">
          <div>
            <div className="phline">
              <h1>أخبار عاجلة</h1>
              <span className="count">{toArabicDigits(items.length)} عنوانًا</span>
            </div>
            <p>ما وصل من المصادر خلال آخر ٤٨ ساعة، الأحدث أولًا.</p>
          </div>
        </div>

        <div className="grid" style={{ paddingTop: 4 }}>
          <div className="main">
            {fresh.length === 0 ? (
              <div className="empty" style={{ paddingTop: 16 }}>
                لا توجد أخبار عاجلة في الساعات الأخيرة. هذه أحدث العناوين التي وصلت:
              </div>
            ) : null}

            <div className="feed">
              {items.map((story) => (
                <div key={story.id}>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      fontSize: 11,
                      color: "var(--faint)",
                      paddingTop: 10,
                    }}
                  >
                    <b style={{ color: "var(--ox)" }}>{formatTime(story.publishedAt)}</b>
                    <span>{story.source}</span>
                  </div>
                  <StoryRow story={story} showSummary={Boolean(story.summary)} />
                </div>
              ))}
            </div>

            <p className="disclaimer">
              صفحة العاجل تعرض ما وصل من المصادر المسجلة، ولكل خبر رابط إلى مصدره الأصلي. نتحقق من
              العناوين قبل نشرها، ولا نضيف أرقامًا أو اقتباسات غير موجودة في المصدر.
            </p>
            <div style={{ height: 20 }} />
          </div>

          <aside className="rail">
            <RailLatest />
            <RailAbout />
          </aside>
        </div>
      </div>
    </Chrome>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import Chrome from "@/components/Chrome";
import MetroMap from "@/components/MetroMap";
import StoryRow from "@/components/StoryRow";
import { RailAbout, RailLatest } from "@/components/Rail";
import { bySection, latest } from "@/lib/feed";
import { toArabicDigits } from "@/lib/format";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "مترو الأنفاق والنقل | مترو مصر",
  description: "خطوط مترو الأنفاق والمحطات والتوسعات، وأخبار النقل والقطارات والقطار الكهربائي.",
  alternates: { canonical: absolute("/metro/") },
};

export default function MetroPage() {
  const metro = bySection("metro");
  const transport = bySection("transport");
  const stories = [...metro, ...transport].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>مترو الأنفاق والنقل</span>
        </nav>

        <div className="pagehead">
          <div>
            <div className="phline">
              <h1>مترو الأنفاق والنقل</h1>
              <span className="count">{toArabicDigits(stories.length)} عنوانًا</span>
            </div>
            <p>خطوط المترو والمحطات والتوسعات، وأخبار القطارات والقطار الكهربائي والمونوريل.</p>
          </div>
        </div>

        <div className="metro-wrap">
          <div>
            <MetroMap />
          </div>

          <aside>
            <div className="shead" style={{ marginTop: 0 }}>
              <h2>أخبار النقل</h2>
            </div>
            {stories.length ? (
              <div className="feed">
                {stories.map((story) => (
                  <StoryRow key={story.id} story={story} showSummary={Boolean(story.summary)} />
                ))}
              </div>
            ) : (
              <>
                <p className="empty">
                  لم يصل خبر في ملف النقل بعد. هذه أحدث العناوين التي وصلت إلى الموقع:
                </p>
                <div className="feed">
                  {latest(5).map((story) => (
                    <StoryRow key={story.id} story={story} showSummary={false} />
                  ))}
                </div>
              </>
            )}
          </aside>
        </div>

        <div className="grid">
          <div className="main">
            <div className="shead">
              <h2>ملف النقل في الموقع</h2>
              <Link href="/wire/">كل العناوين ←</Link>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.95, color: "var(--soft)", margin: "10px 0 0" }}>
              نتابع في هذا الملف خطوط المترو الستة القائمة والجديدة، والقطار الكهربائي الخفيف، والمونوريل،
              وأخبار الطرق والسكك الحديدية. كل خبر يظهر باسم مصدره ورابطه، ونعرض هنا ما تعلنه المصادر
              الرسمية أو تنشره المواقع المسجلة.
            </p>
            <div style={{ height: 26 }} />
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

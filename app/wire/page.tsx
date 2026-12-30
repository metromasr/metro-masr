import type { Metadata } from "next";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import { latestArticles } from "@/lib/queries";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "آخر الأخبار | مترو مصر",
  description: "كل خبر ننشره، الأحدث أولًا، بتاريخه وساعته.",
  alternates: { canonical: absolute("/wire/") },
};

/**
 * آخر الأخبار: every story the site publishes, newest first, with its date and
 * time, in the same card the front page uses. It reads the same published list
 * the section fronts read, so nothing published can be missing here and
 * nothing here can be absent from its section.
 */
export default function WirePage() {
  const stories = latestArticles();
  return (
    <Chrome>
      <div className="wrap" style={{ paddingBottom: 30 }}>
        <div className="pagehead">
          <div>
            <h1>آخر الأخبار</h1>
            <p>كل خبر ننشره، الأحدث أولًا، بتاريخه وساعته. {stories.length} خبرًا.</p>
          </div>
        </div>
        <div className="cards">
          {stories.map((story) => (
            <ArticleCard key={story.slug} article={story} showClock />
          ))}
        </div>
      </div>
    </Chrome>
  );
}

import Link from "next/link";
import { sectionLabel } from "@/lib/sections";
import { stamp } from "@/lib/format";
import type { Story } from "@/lib/feed";

export default function LeadStory({
  story,
  showKicker = true,
}: {
  story: Story;
  showKicker?: boolean;
}) {
  const dek = story.summary ?? (story.edited ? story.sourceTitle : null);

  return (
    <section className="lead">
      {showKicker ? (
        <div className="kick">
          <Link href={`/section/${story.section}/`}>{sectionLabel(story.section)}</Link>
        </div>
      ) : null}

      <h2>
        <Link href={`/news/${story.id}/`}>{story.headline}</Link>
      </h2>

      {dek ? <p className="dek">{dek}</p> : null}

      <div className="meta">
        <span>{stamp(story.publishedAt)}</span>
        <span>·</span>
        <span>المصدر: {story.source}</span>
        <span>·</span>
        <a className="out" href={story.url} target="_blank" rel="noopener noreferrer nofollow">
          اقرأ الخبر في {story.source} ↗
        </a>
      </div>
    </section>
  );
}

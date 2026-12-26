import Link from "next/link";
import { sectionLabel } from "@/lib/sections";
import { stamp } from "@/lib/format";
import type { Story } from "@/lib/feed";

export default function StoryRow({
  story,
  showSummary = true,
  showKicker = true,
}: {
  story: Story;
  showSummary?: boolean;
  showKicker?: boolean;
}) {
  return (
    <article className="item">
      <div className="top">
        {showKicker ? (
          <>
            <Link className="kick" href={`/section/${story.section}/`}>
              {sectionLabel(story.section)}
            </Link>
            <span className="dot" />
          </>
        ) : null}
        <span>{stamp(story.publishedAt)}</span>
      </div>

      <h3>
        <Link href={`/news/${story.id}/`}>{story.headline}</Link>
      </h3>

      {showSummary && story.summary ? <p>{story.summary}</p> : null}

      <div className="foot">
        <span>المصدر: {story.source}</span>
        <span>·</span>
        <a className="out" href={story.url} target="_blank" rel="noopener noreferrer nofollow">
          اقرأ في المصدر ↗
        </a>
      </div>
    </article>
  );
}

import Link from "next/link";
import { Bolt, Clock } from "./icons";
import { breakingList, formatTime } from "@/lib/queries";

/**
 * One block, three honest states. Only a genuinely flagged item earns the red
 * breaking label; with no editor on duty the default is the neutral heading, so
 * ordinary headlines are never dressed up as breaking news.
 */
export default function Breaking({ exclude = [] }: { exclude?: string[] }) {
  const items = breakingList(5, exclude);
  if (!items.length) return null;

  const flagged = items.filter((item) => item.section === "breaking");
  const state = flagged.length >= 2 ? "breaking" : items.length >= 3 ? "latest" : "picks";

  const head =
    state === "breaking" ? "أخبار عاجلة" : state === "latest" ? "آخر الأخبار" : "مختارات مترو مصر";
  const sub =
    state === "breaking"
      ? "آخر التطورات لحظة بلحظة"
      : state === "latest"
        ? "أبرز المستجدات من مصر والعالم"
        : "تابع أبرز التغطيات والتحليلات";
  const href = state === "breaking" ? "/section/breaking/" : "/most-read/";
  const shown = items.slice(0, 4);

  return (
    <section className="breaking">
      <div className={`rhead${state === "breaking" ? "" : " plain"}`}>
        <Link href={href} style={{ color: "inherit" }}>{head}</Link>
        <span className="ic">{state === "breaking" ? <Bolt size={14} /> : <Clock size={14} />}</span>
      </div>
      <div className="rsub">{sub}</div>
      <div>
        {shown.map((item) => (
          <Link key={item.slug} href={`/news/${item.slug}/`} className="brk-item">
            <span className="h">{formatTime(item.publishedAt)}</span>
            <span className="t">
              {item.title}
              {item.titleRed ? ` ${item.titleRed}` : ""}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

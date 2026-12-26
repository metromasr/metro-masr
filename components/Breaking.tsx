import Link from "next/link";
import { Bolt } from "./icons";
import { breakingList, formatTime } from "@/lib/queries";

export default function Breaking() {
  const items = breakingList(4);
  // a zone with nothing in it hides, header included
  if (!items.length) return null;
  return (
    <section>
      <div className="rhead">
        <Link href="/section/breaking/" style={{ color: "inherit" }}>أخبار عاجلة</Link>
        <span className="ic"><Bolt size={14} /></span>
      </div>
      <div>
        {items.map((item) => (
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

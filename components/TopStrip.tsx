import Link from "next/link";
import { Bolt } from "./icons";
import StripTicker from "./StripTicker";
import TopMeta from "./TopMeta";
import { stripList } from "@/lib/queries";

/**
 * The urgent strip. It stays where it is on the page; what changed is the
 * reading: bigger type, a clear «عاجل» tab at the leading edge, a dot between
 * headlines, every headline a real link to its own page, and one steady speed
 * whatever the number of headlines, so the line never jumps or cuts.
 */
export default function TopStrip() {
  const items = stripList(8).map((item) => ({ slug: item.slug, title: item.title }));

  // A constant reading speed: about eleven characters a second, and never a
  // loop shorter than forty seconds.
  const chars = items.reduce((total, item) => total + item.title.length + 14, 0);
  const seconds = Math.max(40, Math.round(chars / 11));

  return (
    <div className="strip" role="region" aria-label="شريط الأخبار العاجلة">
      <div className="wrap in">
        <TopMeta />

        <Link className="latest" href="/section/breaking/">
          <Bolt size={13} />
          عاجل
        </Link>

        <StripTicker items={items} seconds={seconds} />
      </div>
    </div>
  );
}

import Link from "next/link";
import { Bolt, Facebook, Instagram, Tiktok, XSocial, Youtube } from "./icons";
import TopMeta from "./TopMeta";
import { stripList } from "@/lib/queries";
import { STRIP_MODE } from "@/lib/ui";

/**
 * The urgent strip. It stays where it is on the page; what changed is the
 * reading: bigger type, a clear «عاجل» tab at the leading edge, a dot between
 * headlines, every headline a real link to its own page, and one steady speed
 * whatever the number of headlines, so the line never jumps or cuts.
 */
export default function TopStrip() {
  const items = stripList(8);
  const still = STRIP_MODE === "static";
  // Two identical runs, so the loop has no seam. The second run is out of the
  // tab order: a keyboard user meets each headline once. The still version
  // carries one run and does not move.
  const run = still ? items : [...items, ...items];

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

        <div className={still ? "ticker still" : "ticker"}>
          <div
            className="ticker-track"
            style={still ? undefined : { animationDuration: `${seconds}s` }}
          >
            {run.map((item, index) => (
              <Link
                key={`${item.slug}-${index}`}
                className="tk"
                href={`/news/${item.slug}/`}
                tabIndex={index < items.length ? undefined : -1}
                aria-hidden={index < items.length ? undefined : true}
              >
                <i className="tk-sep" aria-hidden />
                <span className="tk-t">{item.title}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="soc">
          <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="فيسبوك"><Facebook /></a>
          <a href="https://x.com/" target="_blank" rel="noopener noreferrer" aria-label="إكس"><XSocial /></a>
          <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" aria-label="يوتيوب"><Youtube /></a>
          <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="إنستجرام"><Instagram /></a>
          <a href="https://www.tiktok.com/" target="_blank" rel="noopener noreferrer" aria-label="تيك توك"><Tiktok /></a>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Bolt, Facebook, Instagram, Tiktok, XSocial, Youtube } from "./icons";
import TopMeta from "./TopMeta";
import { latest } from "@/lib/feed";

export default function TopStrip() {
  const lines = latest(6);

  return (
    <div className="topbar">
      <div className="wrap in">
        <TopMeta />

        <div className="ticker" aria-label="آخر العناوين">
          <div className="ticker-track">
            {[0, 1].map((round) =>
              lines.map((story) => (
                <Link key={`${round}-${story.id}`} href={`/news/${story.id}/`}>
                  {story.headline}
                </Link>
              ))
            )}
          </div>
        </div>

        <Link className="pill" href="/section/breaking/">
          <Bolt size={11} /> عاجل
        </Link>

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

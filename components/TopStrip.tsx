import Link from "next/link";
import { Bolt, Facebook, Instagram, Tiktok, XSocial, Youtube } from "./icons";
import TopMeta from "./TopMeta";
import { breakingList } from "@/lib/queries";

export default function TopStrip() {
  const lines = breakingList(5).map((a) => `${a.title} ${a.titleRed || ""}`.trim());

  return (
    <div className="strip">
      <div className="wrap in">
        <TopMeta />

        <div className="ticker" aria-label="شريط الأخبار العاجلة">
          <div className="ticker-track">
            {[0, 1].map((k) =>
              lines.map((line, i) => <span key={`${k}-${i}`}>{line}</span>)
            )}
          </div>
        </div>

        <Link className="latest" href="/section/breaking/">
          <Bolt size={11} /> أخبار عاجلة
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

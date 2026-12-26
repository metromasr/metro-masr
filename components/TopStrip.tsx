import { Bolt, Calendar, Cloud, Facebook, Instagram, Tiktok, XSocial, Youtube } from "./icons";
import { tickerLines } from "@/lib/data";

export default function TopStrip() {
  return (
    <div className="strip">
      <div className="wrap in">
        <span className="weather">
          <Cloud size={17} /> القاهرة <b>٢٤°</b>
        </span>

        <div className="ticker" aria-label="شريط الأخبار">
          <div className="ticker-track">
            {[0, 1].map((k) =>
              tickerLines.map((line, i) => <span key={`${k}-${i}`}>{line}</span>)
            )}
          </div>
        </div>

        <span className="latest">
          <Bolt size={11} /> أحدث الأخبار
        </span>

        <span className="date">
          <Calendar size={13} /> السبت، ٢٧ ديسمبر ٢٠٢٦
        </span>

        <div className="soc">
          <a href="#" aria-label="فيسبوك"><Facebook /></a>
          <a href="#" aria-label="إكس"><XSocial /></a>
          <a href="#" aria-label="يوتيوب"><Youtube /></a>
          <a href="#" aria-label="إنستجرام"><Instagram /></a>
          <a href="#" aria-label="تيك توك"><Tiktok /></a>
        </div>
      </div>
    </div>
  );
}

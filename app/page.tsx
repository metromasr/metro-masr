import Link from "next/link";
import Chrome from "@/components/Chrome";
import AboutBox from "@/components/AboutBox";
import ArticleCard from "@/components/ArticleCard";
import Breaking from "@/components/Breaking";
import LeadStory from "@/components/LeadStory";
import MostRead from "@/components/MostRead";
import WireFeed from "@/components/WireFeed";
import Promo from "@/components/Promo";
import SectionCards from "@/components/SectionCards";
import { featured, latestExcept } from "@/lib/queries";

export default function HomePage() {
  const leadSlugs = featured(3).map((a) => a.slug);
  const latest = latestExcept([...leadSlugs, "ahly-zamalek", "metro-phase-four", "data-centers"], 6);

  return (
    <Chrome>
      <div className="wrap body">
        <aside className="rail rail-right">
          <MostRead />
          <Promo />
        </aside>

        <div className="maincol">
          <LeadStory />
          <WireFeed limit={10} heading="أحدث الأخبار من المصادر" />
          <SectionCards />
        </div>

        <aside className="rail rail-left">
          <Breaking />
          <AboutBox />
        </aside>
      </div>

      <div className="wrap">
        <div className="pagehead" style={{ marginTop: 6 }}>
          <div>
            <h1 style={{ fontSize: 24 }}>آخر الأخبار</h1>
          </div>
          <Link href="/most-read/" className="count">الأكثر قراءة ←</Link>
        </div>
        <div className="cardgrid" style={{ paddingBottom: 24 }}>
          {latest.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      </div>
    </Chrome>
  );
}

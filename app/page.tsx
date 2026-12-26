import Chrome from "@/components/Chrome";
import NewsletterBox from "@/components/NewsletterBox";
import Breaking from "@/components/Breaking";
import LeadStory from "@/components/LeadStory";
import MostRead from "@/components/MostRead";
import Promo from "@/components/Promo";
import SectionCards from "@/components/SectionCards";
import { featured } from "@/lib/queries";

export default function HomePage() {
  return (
    <Chrome>
      <div className="wrap body">
        <aside className="rail rail-right">
          <Breaking />
          <NewsletterBox />
        </aside>

        <div className="maincol">
          <LeadStory slides={featured(3)} />
          <SectionCards />
        </div>

        <aside className="rail rail-left">
          <MostRead />
          <Promo />
        </aside>
      </div>
    </Chrome>
  );
}

import Chrome from "@/components/Chrome";
import NewsletterBox from "@/components/NewsletterBox";
import Breaking from "@/components/Breaking";
import LeadStory from "@/components/LeadStory";
import MostRead from "@/components/MostRead";
import Promo from "@/components/Promo";
import SectionCards from "@/components/SectionCards";
import { breakingList, bySection, featured } from "@/lib/queries";

export default function HomePage() {
  const lead = featured(3);
  const leadIds = lead.map((a) => a.slug);
  const railIds = breakingList(5, leadIds).map((a) => a.slug);
  const usedIds = [...leadIds, ...railIds];
  const cardIds = ["sports", "economy", "tech"]
    .map((slug) => bySection(slug).find((a) => !usedIds.includes(a.slug))?.slug)
    .filter((id): id is string => Boolean(id));
  return (
    <Chrome>
      <div className="wrap body">
        <aside className="rail rail-right">
          <Breaking exclude={leadIds} />
          <NewsletterBox />
        </aside>

        <div className="maincol">
          <LeadStory slides={lead} />
          <SectionCards exclude={usedIds} />
        </div>

        <aside className="rail rail-left">
          <MostRead exclude={[...usedIds, ...cardIds]} />
          <Promo />
        </aside>
      </div>
    </Chrome>
  );
}

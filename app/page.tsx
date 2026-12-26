import BottomStrip from "@/components/BottomStrip";
import Breaking from "@/components/Breaking";
import LeadStory from "@/components/LeadStory";
import Masthead from "@/components/Masthead";
import MostRead from "@/components/MostRead";
import NavBar from "@/components/NavBar";
import Newsletter from "@/components/Newsletter";
import Promo from "@/components/Promo";
import SectionCards from "@/components/SectionCards";
import TopStrip from "@/components/TopStrip";

export default function HomePage() {
  return (
    <main className="sheet">
      <TopStrip />
      <Masthead />
      <NavBar />

      <div className="wrap body">
        <aside className="rail rail-right">
          <MostRead />
          <Promo />
        </aside>

        <div className="maincol">
          <LeadStory />
          <SectionCards />
        </div>

        <aside className="rail rail-left">
          <Breaking />
          <Newsletter />
        </aside>
      </div>

      <BottomStrip />

      <div className="wrap">
        <p className="note">
          <b>موقع تجريبي (نسخة تجريبية للتصميم)</b> — جميع الأخبار والأسماء والأرقام هنا افتراضية
          لأغراض العرض فقط. الصور من ويكيميديا كومنز برخصة حرة. © ٢٠٢٦ مترو مصر
        </p>
      </div>
    </main>
  );
}

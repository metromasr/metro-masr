import BottomStrip from "./BottomStrip";
import Masthead from "./Masthead";
import NavBar from "./NavBar";
import TopStrip from "./TopStrip";
import { sectionCounts } from "@/lib/feed";

export default function Chrome({ children }: { children: React.ReactNode }) {
  const counts = sectionCounts();
  return (
    <main className="sheet">
      <TopStrip />
      <Masthead />
      <NavBar counts={counts} />
      {children}
      <BottomStrip />
    </main>
  );
}

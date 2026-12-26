import BottomStrip from "./BottomStrip";
import Masthead from "./Masthead";
import NavBar from "./NavBar";
import TopStrip from "./TopStrip";

export default function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <main className="sheet">
      <TopStrip />
      <Masthead />
      <NavBar />
      {children}
      <BottomStrip />
    </main>
  );
}

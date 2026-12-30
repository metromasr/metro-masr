import BottomStrip from "./BottomStrip";
import Masthead from "./Masthead";
import NavBar from "./NavBar";

export default function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <main className="sheet">
      <Masthead />
      <NavBar />
      {children}
      <BottomStrip />
    </main>
  );
}

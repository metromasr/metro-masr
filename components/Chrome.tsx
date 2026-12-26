import BottomStrip from "./Footer";
import Masthead from "./Masthead";
import NavBar from "./NavBar";
import TopStrip from "./TopStrip";

export default function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <main className="sheet" id="top">
      <a className="skip" href="#main">تجاوز إلى المحتوى</a>
      <TopStrip />
      <Masthead />
      <NavBar />
      {children}
      <BottomStrip />
    </main>
  );
}

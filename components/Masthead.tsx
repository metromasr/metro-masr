import Link from "next/link";
import { asset } from "@/lib/asset";

export default function Masthead() {
  return (
    <header className="mast">
      <img className="art art-sky" src={asset("/img/art-cairo.svg")} alt="" aria-hidden />
      <img className="art art-train" src={asset("/img/art-metro.svg")} alt="" aria-hidden />

      <div className="wrap">
        <div className="grid3">
          <div className="pulse">
            <b>نبض العاصمة</b>
            <span>تغطية على مدار الساعة</span>
          </div>

          <div className="brand">
            <Link href="/" className="brandname" aria-label="مترو مصر — الصفحة الرئيسية">
              مترو <span className="red">مصر</span>
            </Link>
            <div className="latin">METRO EGYPT</div>
            <div className="tagline">
              <i />
              <span>أخبار مصر .. أسرع وأقرب لك</span>
              <i />
            </div>
          </div>

          <div className="motto">
            <b>
              مصر دائمًا
              <br />
              في المقدمة
            </b>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="rules">
          <div className="r3" />
          <div className="r1" />
        </div>
      </div>
    </header>
  );
}

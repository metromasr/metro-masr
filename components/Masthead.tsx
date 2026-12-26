import { asset } from "@/lib/asset";

export default function Masthead() {
  return (
    <header className="mast">
      <img className="art art-a" src={asset("/img/metro3.jpg")} alt="" aria-hidden />
      <img className="art art-b" src={asset("/img/cairo.jpg")} alt="" aria-hidden />

      <div className="wrap">
        <div className="brand">
          <h1>
            مترو <span className="red">مصر</span>
          </h1>
          <div className="latin">Metro Masr</div>
          <div className="tagline">
            <i />
            <span>أخبار مصر .. أسرع وأقرب لك</span>
            <i />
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

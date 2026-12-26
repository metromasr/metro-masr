import { asset } from "@/lib/asset";
import { staticSrcSet } from "@/lib/img";
import { ArrowLeft } from "./icons";

export default function Promo() {
  return (
    <div className="promo">
      <img src={asset("/img/pyramids.jpg")} srcSet={staticSrcSet("/img/pyramids.jpg")} sizes="(max-width: 900px) 100vw, 420px" alt="أهرامات الجيزة" loading="lazy" decoding="async" />
      <div className="ov">
        <b>
          مصر .. أرض
          <br />
          العظماء
        </b>
        <span>ملف خاص عن كنوز مصر وآثارها</span>
        <span className="btn">
          اكتشف المزيد <ArrowLeft size={11} />
        </span>
      </div>
    </div>
  );
}

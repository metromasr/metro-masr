import Link from "next/link";
import { asset } from "@/lib/asset";
import { ArrowLeft } from "./icons";

export default function Promo() {
  return (
    <Link className="promo" href="/section/culture/">
      <img src={asset("/img/art-pyramids.svg")} alt="أهرامات الجيزة" />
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
    </Link>
  );
}

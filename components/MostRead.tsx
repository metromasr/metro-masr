import Link from "next/link";
import { asset } from "@/lib/asset";
import { Chart } from "./icons";
import { mostRead } from "@/lib/data";

const numbers = ["١", "٢", "٣", "٤", "٥"];

export default function MostRead() {
  return (
    <section>
      <div className="rhead">
        <span>الأكثر قراءة</span>
        <span className="ic"><Chart size={15} /></span>
      </div>
      <div>
        {mostRead.map((item, i) => (
          <Link key={item.title} href="/section/مصر" className="mr-item">
            <h4>{item.title}</h4>
            <img src={asset(item.image)} alt="" />
            <span className="num">{numbers[i]}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

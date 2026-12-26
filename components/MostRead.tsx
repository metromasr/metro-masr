import Link from "next/link";
import { Chart } from "./icons";
import { mostRead } from "@/lib/queries";
import { asset } from "@/lib/asset";
import { srcSet } from "@/lib/img";

const numbers = ["١", "٢", "٣", "٤", "٥", "٦"];

export default function MostRead({ exclude = [] }: { exclude?: string[] }) {
  const items = mostRead(5, exclude);
  if (!items.length) return null;
  return (
    <section className="mostread-block">
      <div className="rhead">
        <Link href="/most-read/" style={{ color: "inherit" }}>الأكثر قراءة</Link>
        <span className="ic"><Chart size={15} /></span>
      </div>
      <div>
        {items.map((item, i) => (
          <Link key={item.slug} href={`/news/${item.slug}/`} className="mr-item">
            <span className="num">{numbers[i]}</span>
            {item.image ? <img src={asset(item.image)} srcSet={srcSet(item.image)} sizes="64px" alt={item.imageAlt || item.title} loading="lazy" decoding="async" /> : null}
            <h4>
              {item.title}
              {item.titleRed ? ` ${item.titleRed}` : ""}
            </h4>
          </Link>
        ))}
      </div>
    </section>
  );
}

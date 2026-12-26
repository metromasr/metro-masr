import type { Metadata } from "next";
import Chrome from "@/components/Chrome";
import Link from "next/link";
import { mostRead, toArabicDigits } from "@/lib/queries";
import { sectionLabel } from "@/lib/sections";
import { formatDate } from "@/lib/queries";
import { absolute } from "@/lib/site";
import { asset } from "@/lib/asset";
import { srcSet } from "@/lib/img";

export const metadata: Metadata = {
  title: "الأكثر قراءة | مترو مصر",
  description: "الأخبار الأكثر قراءة على مترو مصر.",
  alternates: { canonical: absolute("/most-read/") },
};

export default function MostReadPage() {
  const items = mostRead(10);
  return (
    <Chrome>
      <div className="wrap" style={{ paddingBottom: 30 }}>
        <div className="pagehead">
          <div>
            <h1>الأكثر قراءة</h1>
            <p>الأخبار التي يتابعها القراء أكثر من غيرها.</p>
          </div>
          <span className="count">{toArabicDigits(items.length)} خبرًا</span>
        </div>

        <div className="reslist">
          {items.map((a, i) => (
            <Link key={a.slug} href={`/news/${a.slug}/`} className="acard slim">
              {a.image ? <img src={asset(a.image)} srcSet={srcSet(a.image)} sizes="120px" alt={a.imageAlt} loading="lazy" decoding="async" /> : null}
              <div>
                <div className="meta">
                  <span className="num" style={{ display: "inline-grid", placeItems: "center", width: 20, height: 20, borderRadius: "50%", border: "1.5px solid var(--ox)", color: "var(--ox)", fontSize: 11, fontWeight: 800 }}>
                    {toArabicDigits(i + 1)}
                  </span>
                  <span className="kick">{sectionLabel(a.section)}</span>
                  <span className="dotsep">•</span>
                  <span>{formatDate(a.publishedAt)}</span>
                </div>
                <h3>
                  {a.title} {a.titleRed ?? ""}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Chrome>
  );
}

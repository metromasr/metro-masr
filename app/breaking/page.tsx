import type { Metadata } from "next";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import { breakingList, formatTime, formatDate } from "@/lib/queries";
import { sectionLabel } from "@/lib/sections";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "أخبار عاجلة | مترو مصر",
  description: "آخر الأخبار العاجلة على مترو مصر.",
  alternates: { canonical: absolute("/breaking/") },
};

export default function BreakingPage() {
  const items = breakingList(20);
  return (
    <Chrome>
      <div className="wrap" style={{ paddingBottom: 30 }}>
        <div className="pagehead">
          <div>
            <h1>أخبار عاجلة</h1>
            <p>متابعة مباشرة للخبار العاجلة، الأحدث أولًا.</p>
          </div>
        </div>
        {items.map((a) => (
          <div key={a.slug} style={{ borderBottom: "1px solid var(--line)", padding: "12px 0" }}>
            <div className="meta" style={{ fontSize: 11, color: "var(--faint)", display: "flex", gap: 8 }}>
              <span style={{ color: "var(--ox)", fontWeight: 800 }}>{formatTime(a.publishedAt)}</span>
              <span>{formatDate(a.publishedAt)}</span>
              <span>{sectionLabel(a.section)}</span>
            </div>
            <ArticleCard article={a} variant="slim" showImage={false} />
          </div>
        ))}
      </div>
    </Chrome>
  );
}

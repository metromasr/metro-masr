import type { Metadata } from "next";
import Chrome from "@/components/Chrome";
import ArticleCard from "@/components/ArticleCard";
import MetroMap from "@/components/MetroMap";
import { bySection } from "@/lib/queries";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "مترو الأنفاق والنقل | مترو مصر",
  description: "خطوط مترو الأنفاق والمحطات والتوسعات، وأخبار النقل والقطارات.",
  alternates: { canonical: absolute("/metro/") },
};

export default function MetroPage() {
  const metro = bySection("metro");
  const transport = bySection("transport");
  const all = [...metro, ...transport];

  return (
    <Chrome>
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>مترو الأنفاق والنقل</h1>
            <p>الخطوط والمحطات والتوسعات، وأخبار القطارات والقطار الكهربائي والمونوريل.</p>
          </div>
        </div>

        <div className="metro-wrap">
          <div>
            <MetroMap />
          </div>

          <aside>
            {metro.length ? (
              <div className="aside-card">
                <h3>آخر أخبار المترو</h3>
                {metro.map((a) => (
                  <ArticleCard key={a.slug} article={a} variant="slim" />
                ))}
              </div>
            ) : null}
            <div className="aside-card">
              <h3>النقل والقطارات</h3>
              {transport.map((a) => (
                <ArticleCard key={a.slug} article={a} variant="slim" />
              ))}
            </div>
          </aside>
        </div>

        <div style={{ paddingBottom: 28 }}>
          <div className="pagehead" style={{ borderBottomWidth: 1 }}>
            <h1 style={{ fontSize: 20 }}>كل أخبار النقل</h1>
          </div>
          <div className="cardgrid">
            {all.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      </div>
    </Chrome>
  );
}

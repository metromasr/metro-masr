import Link from "next/link";
import { ArrowLeft, Ball, Chip, Coins } from "./icons";
import { bySection } from "@/lib/queries";
import { sectionLabel } from "@/lib/sections";
import { asset } from "@/lib/asset";

const TRIPLE = [
  { slug: "sports", Icon: Ball },
  { slug: "economy", Icon: Coins },
  { slug: "tech", Icon: Chip },
];

export default function SectionCards({ exclude = [] }: { exclude?: string[] }) {
  const skip = new Set(exclude);
  const cards = TRIPLE.flatMap((t) => {
    const article = bySection(t.slug).find((a) => !skip.has(a.slug));
    return article ? [{ ...t, article }] : [];
  });

  if (!cards.length) return null;
  return (
    <div className="cards">
      {cards.map(({ slug, Icon, article }) => (
        <Link key={slug} href={`/news/${article.slug}/`} className="card">
          <div className="ch">
            <span>{sectionLabel(slug)}</span>
            <Icon size={16} />
          </div>
          <div className="cb">
            <h3>
              {article.title}
              {article.titleRed ? ` ${article.titleRed}` : ""}
            </h3>
            {article.image ? (
              <img src={asset(article.image)} alt={article.imageAlt} loading="lazy" />
            ) : null}
            <span className="more">
              اقرأ المزيد <ArrowLeft size={11} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}


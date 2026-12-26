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

export default function SectionCards() {
  const cards = TRIPLE.map((t) => ({ ...t, article: bySection(t.slug)[0] })).filter((c) => c.article);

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
            <img src={asset(article.image ?? article.standIn)} alt={article.imageAlt} loading="lazy" />
            <span className="more">
              اقرأ المزيد <ArrowLeft size={11} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

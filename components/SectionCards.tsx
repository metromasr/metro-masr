import Link from "next/link";
import { ArrowLeft, Ball, Chip, Coins } from "./icons";
import { asset } from "@/lib/asset";
import { sectionCards, type IconName } from "@/lib/data";

const icons: Record<IconName, (p: { size?: number }) => React.JSX.Element> = {
  ball: Ball,
  coins: Coins,
  chip: Chip,
};

export default function SectionCards() {
  return (
    <div className="cards">
      {sectionCards.map((card) => {
        const Icon = icons[card.icon];
        return (
          <Link key={card.section} href={card.href} className="card">
            <div className="ch">
              <span>{card.section}</span>
              <Icon size={16} />
            </div>
            <div className="cb">
              <h3>{card.title}</h3>
              <img src={asset(card.image)} alt="" />
              <span className="more">
                اقرأ المزيد <ArrowLeft size={11} />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

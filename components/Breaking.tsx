import { Bolt } from "./icons";
import { breaking } from "@/lib/data";

export default function Breaking() {
  return (
    <section>
      <div className="rhead">
        <span>أخبار عاجلة</span>
        <span className="ic"><Bolt size={14} /></span>
      </div>
      <div>
        {breaking.map((item) => (
          <div key={item.title} className="brk-item">
            <span className="t">{item.title}</span>
            <span className="h">{item.time}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

import Link from "next/link";
import { ArrowLeft } from "./icons";

export default function AboutBox() {
  return (
    <section className="news">
      <div className="hd">عن مترو مصر</div>
      <p>
        صحيفة إلكترونية مصرية مستقلة، تهتم بأخبار مصر والعالم وبملف النقل ومترو الأنفاق.
        هذه نسخة تجريبية قيد التطوير، والمحتوى المنشور فيها للعرض.
      </p>
      <Link className="cta" href="/about/" style={{ marginTop: 4, fontSize: 12, padding: "7px 12px" }}>
        تعرّف على الموقع <ArrowLeft size={11} />
      </Link>
      <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11.5 }}>
        <Link href="/editorial/" style={{ color: "var(--ox)", fontWeight: 700 }}>سياسة النشر</Link>
        <Link href="/privacy/" style={{ color: "var(--ox)", fontWeight: 700 }}>الخصوصية</Link>
        <Link href="/about/#contact" style={{ color: "var(--ox)", fontWeight: 700 }}>اتصل بنا</Link>
      </div>
    </section>
  );
}

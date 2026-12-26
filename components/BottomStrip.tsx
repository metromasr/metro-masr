import Link from "next/link";
import { SECTIONS } from "@/lib/sections";
import { sources, storyCount } from "@/lib/feed";
import { toArabicDigits } from "@/lib/format";

export default function BottomStrip() {
  const feeds = sources();

  return (
    <>
      <div className="bottom">
        <div className="wrap in">
          <i />
          <span>مترو مصر .. دائمًا معك</span>
          <i />
        </div>
      </div>

      <footer className="wrap footer">
        <div className="frow">
          <div>
            <b>مترو مصر</b>
            <p>صحيفة إلكترونية مصرية — أخبار على مدار الساعة.</p>
          </div>
          <nav aria-label="أقسام الموقع في التذييل">
            {SECTIONS.slice(0, 6).map((s) => (
              <Link key={s.slug} href={`/section/${s.slug}/`}>{s.label}</Link>
            ))}
          </nav>
          <nav aria-label="صفحات الموقع">
            <Link href="/metro/">خريطة المترو</Link>
            <Link href="/wire/">من المصادر</Link>
            <Link href="/most-read/">أحدث الأخبار</Link>
            <Link href="/about/">عن الموقع</Link>
            <Link href="/editorial/">سياسة النشر والتصحيح</Link>
            <Link href="/privacy/">سياسة الخصوصية</Link>
          </nav>
        </div>
        <p className="note">
          © ٢٠٢٦ مترو مصر. عناوين الأخبار مذكورة كما وردت من مصادرها، والنص الكامل لكل خبر على موقع
          مصدره. لا يُعاد نشر نصوص المواقع الأخرى. المصادر: {feeds.map((f) => f.name).join("، ")} —{" "}
          {toArabicDigits(storyCount())} عنوانًا منشورًا. الصور المستخدمة توضيحية من ويكيميديا كومنز
          برخصة حرة، ومصدرها مذكور أسفل كل صورة.
        </p>
      </footer>
    </>
  );
}

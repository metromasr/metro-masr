import Link from "next/link";
import { SECTIONS } from "@/lib/sections";
import { sources, storyCount } from "@/lib/feed";
import { toArabicDigits } from "@/lib/format";

export default function Footer() {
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
            <b>
              مترو <span className="red">مصر</span>
            </b>
            <p>
              صحيفة إلكترونية مصرية، أخبار على مدار الساعة، وعناوين من مصادر مسجلة مع رابط كل خبر إلى
              مصدره الأصلي.
            </p>
          </div>

          <nav aria-label="أقسام الموقع">
            {SECTIONS.slice(0, 7).map((s) => (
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
            <Link href="/search/">البحث</Link>
          </nav>
        </div>

        <p className="note">
          © ٢٠٢٦ مترو مصر. عناوين الأخبار مذكورة كما وردت من مصادرها، والنص الكامل لكل خبر على موقع
          مصدره. لا يُعاد نشر نصوص المواقع الأخرى. المصادر الحالية:{" "}
          {feeds.map((f) => f.name).join("، ")} — {toArabicDigits(storyCount())} عنوانًا منشورًا. صور
          واجهة الموقع من ويكيميديا كومنز برخصة حرة.{" "}
          <Link href="/editorial/">سياسة النشر</Link>.
        </p>
      </footer>
    </>
  );
}

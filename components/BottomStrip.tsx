import Link from "next/link";
import { SECTIONS } from "@/lib/sections";
import { storyCount } from "@/lib/feed";
import { toArabicDigits } from "@/lib/format";

export default function BottomStrip() {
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
            <Link href="/wire/">آخر الوارد</Link>
            <Link href="/most-read/">أحدث الأخبار</Link>
            <Link href="/about/">عن الموقع</Link>
            <Link href="/editorial/">سياسة النشر والتصحيح</Link>
            <Link href="/privacy/">سياسة الخصوصية</Link>
          </nav>
        </div>
        <p className="note">
          © ٢٠٢٦ مترو مصر — صحيفة إلكترونية مصرية، تحريرها لنفسها. {toArabicDigits(storyCount())} خبرًا
          منشورًا، ولكل خبر رابط إلى صفحته الأصلية. الصور من الخبر نفسه.
        </p>
      </footer>
    </>
  );
}

import Link from "next/link";
import { SECTIONS } from "@/lib/sections";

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
            <Link href="/about/">عن الموقع</Link>
            <Link href="/editorial/">سياسة النشر والتصحيح</Link>
            <Link href="/privacy/">سياسة الخصوصية</Link>
            <Link href="/most-read/">الأكثر قراءة</Link>
            <Link href="/search/">البحث</Link>
            <Link href="/wire/">من المصادر</Link>
          </nav>
        </div>
        <p className="note">
          <b>نسخة تجريبية</b> — الأخبار المنشورة هنا محتوى تجريبي للعرض، والصورة توضيحية من ويكيميديا كومنز
          برخصة حرة. لا تُعاد نشر نصوص من مواقع أخرى؛ ما يظهر من المصادر هو عنوان ورابط إلى المصدر الأصلي.
          © ٢٠٢٦ مترو مصر
        </p>
      </footer>
    </>
  );
}

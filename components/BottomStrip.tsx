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
            <nav className="social" aria-label="تابعنا على الشبكات">
              <a href="https://www.instagram.com/metromasr" target="_blank" rel="me noopener" aria-label="إنستجرام">
                <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.1" />
                  <circle cx="12" cy="12" r="4.15" />
                  <circle cx="17.15" cy="6.9" r="1.05" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a href="https://www.tiktok.com/@metro.masr" target="_blank" rel="me noopener" aria-label="تيك توك">
                <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
                  <path d="M12.53 1.6h3.02c.13 1.28.75 2.44 1.7 3.23.72.6 1.63.95 2.58 1.03v3.05a8.4 8.4 0 0 1-4.24-1.35v6.75a5.9 5.9 0 1 1-5.9-5.9c.3 0 .6.02.89.07v3.12a2.9 2.9 0 1 0 2.05 2.77V1.6z" />
                </svg>
              </a>
            </nav>
          </div>
          <nav aria-label="أقسام الموقع في التذييل">
            {SECTIONS.slice(0, 6).map((s) => (
              <Link key={s.slug} href={`/section/${s.slug}/`}>{s.label}</Link>
            ))}
          </nav>
          <nav aria-label="صفحات الموقع">
            <Link href="/metro/">خريطة المترو</Link>
            <Link href="/wire/">آخر الوارد</Link>
            <Link href="/wire/">أحدث الأخبار</Link>
            <Link href="/about/">عن الموقع</Link>
            <Link href="/editorial/">سياسة النشر والتصحيح</Link>
            <Link href="/privacy/">سياسة الخصوصية</Link>
            <a href="mailto:metro.masr.news@gmail.com">اتصل بنا</a>
          </nav>
        </div>
        <p className="note">© ٢٠٢٦ مترو مصر — صحيفة إلكترونية مصرية، تحريرها لنفسها.</p>
        <p className="note contact">
          <a href="mailto:metro.masr.news@gmail.com" dir="ltr">metro.masr.news@gmail.com</a>
        </p>
      </footer>
    </>
  );
}


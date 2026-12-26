import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Chrome from "@/components/Chrome";
import WireExplorer from "@/components/WireExplorer";
import { allStories } from "@/lib/feed";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "من المصادر | مترو مصر",
  description: "كل العناوين التي جمعها الموقع من مصادره، مع رابط كل خبر إلى صفحته الأصلية.",
  alternates: { canonical: absolute("/wire/") },
  robots: { index: false, follow: true },
};

export default function WirePage() {
  const stories = allStories();

  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>من المصادر</span>
        </nav>

        <div className="pagehead">
          <div>
            <h1>من المصادر</h1>
            <p>
              كل العناوين التي جمعها الموقع من مصادره المسجلة، مرتبة من الأحدث. لكل عنوان رابط إلى
              صفحته الأصلية، ولا يُنشر نص أي خبر من موقع آخر.
            </p>
          </div>
        </div>

        <Suspense fallback={<p className="searchinfo">جارٍ تحميل العناوين…</p>}>
          <WireExplorer stories={stories} />
        </Suspense>

        <p className="disclaimer">
          هذه الصفحة تعرض عناوين الأخبار وروابطها فقط. النص الكامل والحقوق محفوظة لموقع المصدر،
          ولم يُمنح أي مصدر إذنًا صريحًا بإعادة النشر، ولذلك لا يُخزَّن أي نص.
        </p>
      </div>
    </Chrome>
  );
}

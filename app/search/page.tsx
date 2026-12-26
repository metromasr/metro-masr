import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Chrome from "@/components/Chrome";
import SearchClient from "@/components/SearchClient";
import { allStories } from "@/lib/feed";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "البحث | مترو مصر",
  description: "ابحث في عناوين الأخبار المنشورة على مترو مصر.",
  alternates: { canonical: absolute("/search/") },
  robots: { index: false },
};

export default function SearchPage() {
  return (
    <Chrome>
      <div className="wrap" id="main">
        <nav className="crumbs" aria-label="مسار التنقل">
          <Link href="/">الرئيسية</Link>
          <span className="sep">/</span>
          <span>البحث</span>
        </nav>

        <div className="pagehead">
          <div>
            <h1>البحث</h1>
            <p>ابحث في العناوين والملخصات وأسماء المصادر.</p>
          </div>
        </div>

        <Suspense fallback={<p className="searchinfo">جارٍ التحميل…</p>}>
          <SearchClient stories={allStories()} />
        </Suspense>
        <div style={{ height: 30 }} />
      </div>
    </Chrome>
  );
}

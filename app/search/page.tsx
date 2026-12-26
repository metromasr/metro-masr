import type { Metadata } from "next";
import { Suspense } from "react";
import Chrome from "@/components/Chrome";
import SearchClient from "@/components/SearchClient";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "البحث | مترو مصر",
  description: "ابحث في أخبار مترو مصر وأقسامها.",
  alternates: { canonical: absolute("/search/") },
  robots: { index: false },
};

export default function SearchPage() {
  return (
    <Chrome>
      <div className="wrap" style={{ paddingBottom: 30 }}>
        <div className="pagehead">
          <div>
            <h1>البحث</h1>
            <p>ابحث في عناوين الأخبار وملخصاتها ووسومها.</p>
          </div>
        </div>
        <Suspense fallback={<p className="searchinfo">جارٍ التحميل…</p>}>
          <SearchClient />
        </Suspense>
      </div>
    </Chrome>
  );
}

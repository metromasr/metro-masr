import type { Metadata } from "next";
import Link from "next/link";
import Chrome from "@/components/Chrome";

export const metadata: Metadata = {
  title: "الصفحة غير موجودة | مترو مصر",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <Chrome>
      <div className="wrap stub" style={{ padding: "50px 0 70px" }}>
        <h2>الصفحة غير موجودة</h2>
        <p>الرابط الذي فتحته غير صحيح أو أن الخبر لم يعد متاحًا.</p>
        <p style={{ marginTop: 14 }}>
          <Link href="/" style={{ color: "var(--ox)", fontWeight: 700 }}>العودة للرئيسية ←</Link>
        </p>
      </div>
    </Chrome>
  );
}

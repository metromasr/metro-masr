import Link from "next/link";
import Chrome from "@/components/Chrome";

export default function NotFound() {
  return (
    <Chrome>
      <div className="wrap" id="main" style={{ paddingTop: 40, paddingBottom: 70 }}>
        <h1 style={{ fontFamily: "var(--display)", fontSize: 32, margin: 0 }}>الصفحة غير موجودة</h1>
        <p>الرابط الذي فتحته غير صحيح أو أن الخبر لم يعد متاحًا.</p>
        <p style={{ marginTop: 14 }}>
          <Link href="/" style={{ color: "var(--ox)", fontWeight: 700 }}>العودة للرئيسية ←</Link>
        </p>
      </div>
    </Chrome>
  );
}

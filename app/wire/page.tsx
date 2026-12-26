import type { Metadata } from "next";
import Chrome from "@/components/Chrome";
import WireClient from "@/components/WireClient";
import { absolute } from "@/lib/site";

export const metadata: Metadata = {
  title: "من المصادر | مترو مصر",
  description: "عناوين أخبار من مصادر مسجلة، مع رابط كل خبر إلى مصدره الأصلي.",
  alternates: { canonical: absolute("/wire/") },
  robots: { index: false, follow: true },
};

export default function WirePage() {
  return (
    <Chrome>
      <div className="wrap" style={{ paddingBottom: 30 }}>
        <div className="pagehead">
          <div>
            <h1>من المصادر</h1>
            <p>
              عناوين يجمعها نظام آلي كل ربع ساعة من تغذيات RSS مسجلة، مع رابط كل خبر إلى مصدره.
              لا ننشر نص أي خبر من مصدر آخر.
            </p>
          </div>
        </div>
        <WireClient />
      </div>
    </Chrome>
  );
}

import type { Metadata, Viewport } from "next";
import Chrome from "@/components/Chrome";
import AdminApp from "@/components/admin/AdminApp";
import { SITE } from "@/lib/site";

const base = SITE.basePath;

export const metadata: Metadata = {
  title: "لوحة مترو مصر",
  robots: { index: false, follow: false },
  manifest: `${base}/admin/manifest.webmanifest`,
  applicationName: "لوحة مترو مصر",
  appleWebApp: {
    capable: true,
    title: "لوحة مترو مصر",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: `${base}/admin/icon-192.png`, sizes: "192x192", type: "image/png" }],
    apple: [{ url: `${base}/admin/icon-180.png`, sizes: "180x180", type: "image/png" }],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#a01a1a",
};

export default function AdminPage() {
  return (
    <Chrome>
      <AdminApp />
    </Chrome>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE, absolute } from "@/lib/site";
import { robotsMeta } from "@/lib/seo";
import TopStrip from "@/components/TopStrip";

const amiri = localFont({
  src: [
    { path: "./fonts/Amiri-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Amiri-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-amiri",
  display: "swap",
});

const almarai = localFont({
  src: [
    { path: "./fonts/Almarai-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Almarai-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Almarai-ExtraBold.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-almarai",
  display: "swap",
});

const plex = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-plex",
  display: "swap",
});


// iOS Safari's "Request Desktop Site" sends a desktop user agent but keeps the
// phone's narrow layout viewport, so every max-width media query still fires and
// the desktop layout is unreachable. When the browser says it is a desktop, ask
// for the wide viewport explicitly.
const DESKTOP_VIEWPORT = `(function(){try{
  var ua = navigator.userAgent || "";
  var phone = /iPhone|iPod|Android|Windows Phone|Mobile/i.test(ua);
  // only a phone asking for the desktop site: a real desktop with a narrow
  // window must keep the responsive layout
  var smallScreen = Math.min(screen.width || 9999, window.innerWidth) <= 520;
  var desktop = !phone && smallScreen && /Macintosh|Windows NT|X11|CrOS|Linux/i.test(ua);
  if (desktop) {
    document.documentElement.setAttribute("data-desk", "1");
    var m = document.querySelector('meta[name="viewport"]');
    if (m) m.setAttribute("content", "width=1280");
  }
}catch(e){}})();`;


// The urgent strip keeps its place between pages. The offset is applied here,
// before the strip is painted, so the line never starts at the first headline
// and then jumps to the remembered one a moment later.
const STRIP_PHASE = `(function(){try{
  var v = parseInt(localStorage.getItem("mm.strip.phase.v1") || "0", 10);
  if (!(v > 0)) v = Math.floor(Math.random() * 55000);
  document.documentElement.style.setProperty("--strip-phase", "-" + v + "ms");
}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.origin),
  title: {
    default: "مترو مصر | أخبار مصر .. أسرع وأقرب لك",
    template: "%s",
  },
  description: SITE.description,
  applicationName: "مترو مصر",
  alternates: { canonical: absolute("/") },
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    title: "مترو مصر | أخبار مصر .. أسرع وأقرب لك",
    description: SITE.description,
    url: absolute("/"),
    images: [{ url: absolute("/og.jpg"), width: 1200, height: 630, alt: "مترو مصر" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "مترو مصر",
    description: SITE.description,
    images: [absolute("/og.jpg")],
  },
  icons: {
    icon: [{ url: `${SITE.basePath}/favicon.ico`, sizes: "48x48" }],
    shortcut: `${SITE.basePath}/favicon.ico`,
  },
  robots: robotsMeta(),
  other: { "format-detection": "telephone=no" },
};

export const viewport: Viewport = {
  themeColor: "#1b1815",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${amiri.variable} ${almarai.variable} ${plex.variable}`}>
        <script dangerouslySetInnerHTML={{ __html: STRIP_PHASE }} />
        <script dangerouslySetInnerHTML={{ __html: DESKTOP_VIEWPORT }} />
        <TopStrip />
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE, absolute } from "@/lib/site";

const amiri = localFont({
  src: [
    { path: "./fonts/Amiri-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Amiri-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-amiri",
  display: "swap",
});

const almarai = localFont({
  src: [
    { path: "./fonts/Almarai-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Almarai-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/Almarai-ExtraBold.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-almarai",
  display: "swap",
});

const plex = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-plex",
  display: "swap",
});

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
  robots: { index: true, follow: true },
  other: { "format-detection": "telephone=no" },
};

export const viewport: Viewport = {
  themeColor: "#171412",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${amiri.variable} ${almarai.variable} ${plex.variable}`}>
        {children}
      </body>
    </html>
  );
}

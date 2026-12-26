import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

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
  title: "مترو مصر | أخبار مصر .. أسرع وأقرب لك",
  description:
    "مترو مصر: بوابة إخبارية مصرية على مدار الساعة. أخبار مصر والعالم، الاقتصاد، الرياضة، التكنولوجيا والثقافة.",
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

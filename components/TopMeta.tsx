"use client";

import { useEffect, useState } from "react";
import { Calendar, Cloud } from "./icons";
import { toArabicDigits } from "@/lib/queries";

const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

export default function TopMeta() {
  const [now, setNow] = useState<Date | null>(null);
  const [temp, setTemp] = useState<number | null>(null);

  useEffect(() => {
    setNow(new Date());
    let alive = true;
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m&timezone=Africa%2FCairo"
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d && d.current && d.current.temperature_2m != null) {
          setTemp(Math.round(d.current.temperature_2m));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const dateLabel = now
    ? `${DAYS[now.getDay()]}، ${toArabicDigits(now.getDate())} ${MONTHS[now.getMonth()]} ${toArabicDigits(now.getFullYear())}`
    : "";

  return (
    <>
      <span className="weather">
        <Cloud size={17} /> القاهرة
        {temp != null ? <b>{toArabicDigits(temp)}°</b> : null}
      </span>
      <span className="date" suppressHydrationWarning>
        <Calendar size={13} /> {dateLabel || "—"}
      </span>
    </>
  );
}

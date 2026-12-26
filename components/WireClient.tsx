"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { relativeTime, toArabicDigits } from "@/lib/queries";
import { SITE } from "@/lib/site";

type WireItem = {
  id: string;
  title: string;
  url: string;
  sourceId: string;
  sourceName: string;
  section: string;
  publishedAt: string | null;
  discoveredAt: string;
  trust: number;
  licenceStatus: string;
};

type WireData = { generatedAt: string; count: number; items: WireItem[] };

const SECTION_LABEL: Record<string, string> = {
  masr: "مصر",
  world: "عالم",
};

export default function WireClient() {
  const [data, setData] = useState<WireData | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    let alive = true;
    fetch(`${SITE.basePath}/wire/items.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad response"))))
      .then((d: WireData) => {
        if (alive) setData(d);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const items = useMemo(() => {
    if (!data) return [];
    return filter === "all" ? data.items : data.items.filter((i) => i.section === filter);
  }, [data, filter]);

  if (error) {
    return (
      <div className="empty">
        تعذّر تحميل قائمة العناوين الآن.{" "}
        <button
          type="button"
          onClick={() => location.reload()}
          style={{ background: "none", border: 0, color: "var(--ox)", fontWeight: 700, cursor: "pointer", font: "inherit" }}
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!data) return <div className="empty">جارٍ تحميل العناوين…</div>;

  return (
    <>
      <div className="tabs" role="group" aria-label="تصفية حسب القسم" style={{ marginBottom: 10 }}>
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          الكل
        </button>
        <button type="button" aria-pressed={filter === "masr"} onClick={() => setFilter("masr")}>
          مصر
        </button>
        <button type="button" aria-pressed={filter === "world"} onClick={() => setFilter("world")}>
          عالم
        </button>
      </div>

      <p className="searchinfo">
        {toArabicDigits(items.length)} عنوانًا — آخر تحديث {relativeTime(data.generatedAt)}
      </p>

      <div className="reslist">
        {items.map((item) => (
          <a
            key={item.id}
            className="acard slim"
            href={item.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            style={{ textDecoration: "none" }}
          >
            <div
              style={{
                width: 96,
                display: "grid",
                placeItems: "center",
                border: "1px solid var(--line)",
                fontSize: 11,
                fontWeight: 800,
                color: "var(--ox)",
                minHeight: 66,
                padding: 6,
                textAlign: "center",
                lineHeight: 1.4,
              }}
            >
              {item.sourceName}
            </div>
            <div>
              <div className="meta">
                <span className="kick">{SECTION_LABEL[item.section] ?? item.section}</span>
                <span className="dotsep">•</span>
                <span>{item.publishedAt ? relativeTime(item.publishedAt) : "بلا تاريخ"}</span>
                <span className="dotsep">•</span>
                <span>ثقة {toArabicDigits(item.trust)}</span>
              </div>
              <h3 style={{ marginBottom: 4 }}>{item.title}</h3>
              <span style={{ fontSize: 11.5, color: "var(--ox)", fontWeight: 700 }}>
                افتح في المصدر ↗
              </span>
            </div>
          </a>
        ))}
      </div>

      <p className="disclaimer" style={{ marginTop: 20 }}>
        هذه الصفحة تعرض عناوين الأخبار وروابطها من مصادر مسجلة، ولا تعرض نصوصها. النص الكامل والحقوق
        محفوظة لموقع المصدر. لم يُمنح أي مصدر إذنًا صريحًا بإعادة النشر، ولذلك لا يُخزَّن أي نص.
        اقرأ <Link href="/editorial/" style={{ color: "var(--ox)", fontWeight: 700 }}>سياسة النشر</Link>{" "}
        لمعرفة قواعد التحقق والترخيص.
      </p>
    </>
  );
}

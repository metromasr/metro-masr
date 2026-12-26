"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { relativeTime, toArabicDigits } from "@/lib/format";
import { SITE } from "@/lib/site";
import { namesOutlet } from "@/lib/outlets";

type AiFields = {
  headline: string;
  summary: string;
  section: string;
  dupOf: string | null;
  model: string;
  at: string;
};

type WireItem = {
  id: string;
  title: string;
  ai?: AiFields;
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
  breaking: "عاجل",
  economy: "اقتصاد",
  politics: "سياسة",
  sports: "رياضة",
  tech: "تكنولوجيا",
  governorates: "محافظات",
  world: "عالم",
  culture: "ثقافة وفن",
  misc: "منوعات",
  transport: "النقل",
  metro: "مترو",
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
    const visible = data.items
      .filter((i: any) => i.status === "approved")
      // a story that still carries another newsroom's name waits for its rewrite
      .filter((i: any) => !namesOutlet(`${i.rewrite?.headline ?? i.ai?.headline ?? i.title} ${i.rewrite?.summary ?? i.ai?.summary ?? ""}`));
    const withSection = visible.map((i) => ({ ...i, section: i.ai?.section ?? i.section }));
    return filter === "all" ? withSection : withSection.filter((i) => i.section === filter);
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
        <button type="button" aria-pressed={filter === "economy"} onClick={() => setFilter("economy")}>
          اقتصاد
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
              {SECTION_LABEL[item.section] ?? item.section}
            </div>
            <div>
              <div className="meta">
                <span className="kick">{SECTION_LABEL[item.section] ?? item.section}</span>
                <span className="dotsep">•</span>
                <span>{item.publishedAt ? relativeTime(item.publishedAt) : "بلا تاريخ"}</span>
                <span className="dotsep">•</span>
                <span>ثقة {toArabicDigits(item.trust)}</span>
              </div>
              <h3 style={{ marginBottom: 4 }}>{item.ai?.headline ?? item.title}</h3>
              {item.ai?.summary ? (
                <p style={{ margin: "0 0 6px", fontSize: 12.5, lineHeight: 1.7, color: "var(--soft)" }}>
                  {item.ai.summary}
                </p>
              ) : null}
              {item.ai ? (
                <p style={{ margin: "0 0 4px", fontSize: 10.5, color: "var(--faint)" }}>
                  العنوان الأصلي: {item.title}
                </p>
              ) : null}
              <span style={{ fontSize: 11.5, color: "var(--ox)", fontWeight: 700 }}>
                افتح في المصدر ↗
              </span>
            </div>
          </a>
        ))}
      </div>

      <p className="disclaimer" style={{ marginTop: 20 }}>
        آخر ما وصل إلى غرفة أخبار مترو مصر، مرتبًا بحسب الوقت. لكل خبر رابط إلى صفحته الأصلية.
        اقرأ <Link href="/editorial/" style={{ color: "var(--ox)", fontWeight: 700 }}>سياسة النشر</Link>{" "}
        لمعرفة قواعد التحرير والتحقق.
      </p>
    </>
  );
}

"use client";

import { useState } from "react";

type Line = {
  id: string;
  name: string;
  color: string;
  from: string;
  to: string;
  stations: string[];
  status: string;
  path: string;
};

const LINES: Line[] = [
  {
    id: "l1",
    name: "الخط الأول",
    color: "#c0392b",
    from: "حلوان",
    to: "المرج",
    status: "قائم",
    stations: ["حلوان", "المعادي", "دار السلام", "السيدة زينب", "التحرير", "جمال عبد الناصر", "الشهداء", "عين شمس", "المرج"],
    path: "M 40 70 H 580",
  },
  {
    id: "l2",
    name: "الخط الثاني",
    color: "#d68910",
    from: "شبرا الخيمة",
    to: "المنيب",
    status: "قائم",
    stations: ["شبرا الخيمة", "الشهداء", "العتبة", "محمد نجيب", "السادات", "الجيزة", "فيصل", "المنيب"],
    path: "M 310 20 V 240",
  },
  {
    id: "l3",
    name: "الخط الثالث",
    color: "#1e8449",
    from: "عدلي منصور",
    to: "جامعة القاهرة",
    status: "قائم",
    stations: ["عدلي منصور", "الأهرام", "العباسية", "جمال عبد الناصر", "ماسبيرو", "الزمالك", "الكيت كات", "جامعة القاهرة"],
    path: "M 120 240 V 140 H 460",
  },
  {
    id: "l4",
    name: "الخط الرابع",
    color: "#1f4e79",
    from: "المنطقة الشرقية",
    to: "المنطقة الغربية",
    status: "تحت التنفيذ",
    stations: ["محطات تبادلية مع الخطوط القائمة", "محطات جديدة قيد التنفيذ"],
    path: "M 60 180 H 560",
  },
];

export default function MetroMap() {
  const [active, setActive] = useState<string>("l1");
  const line = LINES.find((l) => l.id === active) ?? LINES[0];

  return (
    <div>
      <div className="metro-map">
        <svg viewBox="0 0 620 270" role="img" aria-label="خريطة تخطيطية لخطوط مترو القاهرة">
          <rect x="0" y="0" width="620" height="270" fill="#fbf6ea" />
          {LINES.map((l) => (
            <path
              key={l.id}
              d={l.path}
              fill="none"
              stroke={l.color}
              strokeWidth={active === l.id ? 8 : 5}
              strokeDasharray={l.id === "l4" ? "10 7" : undefined}
              strokeLinecap="round"
              opacity={active === l.id ? 1 : 0.4}
              style={{ cursor: "pointer", transition: "stroke-width .15s ease, opacity .15s ease" }}
              onClick={() => setActive(l.id)}
            />
          ))}
          {([
            { x: 160, y: 70, label: "التحرير", dx: 0, dy: 22, anchor: "middle" },
            { x: 310, y: 70, label: "الشهداء", dx: -10, dy: -10, anchor: "end" },
            { x: 310, y: 140, label: "جمال عبد الناصر", dx: 10, dy: 22, anchor: "start" },
            { x: 430, y: 140, label: "العباسية", dx: 0, dy: -12, anchor: "middle" },
          ] as const).map((st) => (
            <g key={st.label}>
              <circle cx={st.x} cy={st.y} r="5.5" fill="#14110e" stroke="#fbf6ea" strokeWidth="2.5" />
              <text
                x={st.x + st.dx}
                y={st.y + st.dy}
                fontSize="12"
                textAnchor={st.anchor}
                fill="#4b3735"
                style={{ paintOrder: "stroke", stroke: "#fbf6ea", strokeWidth: 4, strokeLinejoin: "round" }}
              >
                {st.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="lines">
        {LINES.map((l) => (
          <button
            key={l.id}
            type="button"
            className="line-card"
            style={{ borderInlineStartColor: l.color }}
            aria-pressed={active === l.id}
            onClick={() => setActive(l.id)}
          >
            <b>
              {l.name} — {l.status}
            </b>
            <span>
              من {l.from} إلى {l.to}
            </span>
          </button>
        ))}
      </div>

      <div className="stationlist" aria-live="polite">
        <span style={{ border: 0, padding: 0, fontWeight: 700, color: "var(--ink)" }}>
          محطات مختارة على {line.name}:
        </span>
        {line.stations.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>

      <p className="disclaimer">
        خريطة تخطيطية مبسطة للعرض فقط، وليست خريطة تشغيل رسمية. قائمة المحطات مختارة وليست كاملة،
        ولا تُعرض مواعيد تشغيل أو أسعار قبل اعتمادها من المصدر الرسمي.
      </p>
    </div>
  );
}

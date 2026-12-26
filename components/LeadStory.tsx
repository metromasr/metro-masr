"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "./icons";
import { sectionLabel } from "@/lib/sections";
import type { Article } from "@/lib/types";
import { asset } from "@/lib/asset";
import { srcSet } from "@/lib/img";

export default function LeadStory({ slides }: { slides: Article[] }) {
  const [i, setI] = useState(0);
  if (slides.length === 0) return null;
  const s = slides[i % slides.length];
  const go = (d: number) => setI((v) => (v + d + slides.length) % slides.length);

  return (
    <section className="lead" aria-label="الخبر الرئيسي">
      <div className="leadtxt">
        <div className="kick">{sectionLabel(s.section)}</div>
        <h1>
          {s.title} <span className="red">{s.titleRed}</span>
        </h1>
        <p className="dek">{s.dek}</p>
        <Link href={`/news/${s.slug}/`} className="cta">
          اقرأ التفاصيل <ArrowLeft size={12} />
        </Link>
      </div>

      <div className="leadmedia">
        <div className="leadimg">
          <div className="frame">
            <img src={asset(s.image ?? s.standIn)} srcSet={srcSet(s.image)} sizes="(max-width: 900px) 100vw, 760px" alt={s.imageAlt} fetchPriority="high" decoding="async" />
            <div className="cap">{s.imageCredit}</div>
            <div className="nav-arrows">
              <button type="button" onClick={() => go(-1)} aria-label="الخبر السابق">
                <ChevronRight size={12} />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="الخبر التالي">
                <ChevronLeft size={12} />
              </button>
            </div>
          </div>
        </div>
        <div className="dots">
          {slides.map((_, k) => (
            <i key={k} className={k === i % slides.length ? "on" : ""} />
          ))}
        </div>
      </div>
    </section>
  );
}

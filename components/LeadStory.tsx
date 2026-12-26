"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "./icons";
import { asset } from "@/lib/asset";
import { leadSlides } from "@/lib/data";

export default function LeadStory() {
  const [i, setI] = useState(0);
  const s = leadSlides[i];
  const go = (d: number) => setI((v) => (v + d + leadSlides.length) % leadSlides.length);

  return (
    <section className="lead" aria-label="الخبر الرئيسي">
      <div className="leadtxt">
        <div className="kick">{s.kicker}</div>
        <h2>
          {s.title} <span className="red">{s.titleRed}</span>
        </h2>
        <p className="dek">{s.dek}</p>
        <Link href={s.href} className="cta">
          اقرأ التفاصيل <ArrowLeft size={12} />
        </Link>
      </div>

      <div className="leadmedia">
        <div className="leadimg">
          <div className="frame">
            <img src={asset(s.image)} alt={s.caption} />
            <div className="cap">{s.caption}</div>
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
          {leadSlides.map((_, k) => (
            <i key={k} className={k === i ? "on" : ""} />
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

const KEY = "mm.strip.index.v1";
const HOLD_MS = 4200;
const SLIDE_MS = 450;

type Item = { slug: string; title: string };

/**
 * Stepped ticker: a headline slides in, stops with the whole headline readable,
 * holds, then slides on to the next. The hold is the long part and the slide is
 * short, so the line still moves without ever slicing a word at the edge.
 */
export default function StripTicker({ items }: { items: Item[] }) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  const indexRef = useRef(0);

  useEffect(() => {
    try {
      const stored = Number(window.localStorage.getItem(KEY) || 0) || 0;
      const start = items.length ? ((stored % items.length) + items.length) % items.length : 0;
      indexRef.current = start;
      setIndex(start);
    } catch {
      /* first visit: start at the first headline */
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onMq = () => setReduced(mq.matches);
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
  }, [items.length]);

  const remember = useCallback(() => {
    try {
      window.localStorage.setItem(KEY, String(indexRef.current));
    } catch {
      /* private mode: starts at the first headline */
    }
  }, []);

  useEffect(() => {
    const save = () => remember();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, [remember]);

  useEffect(() => {
    if (held || items.length < 2) return;
    const id = window.setInterval(() => {
      indexRef.current = (indexRef.current + 1) % items.length;
      setIndex(indexRef.current);
    }, HOLD_MS + SLIDE_MS);
    return () => window.clearInterval(id);
  }, [held, items.length]);

  if (!items.length) return null;

  return (
    <div
      className="ticker"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onTouchStart={() => setHeld(true)}
      onTouchEnd={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <div
        className="ticker-track"
        style={{
          transform: `translateX(${index * 100}%)`,
          transition: reduced ? "none" : `transform ${SLIDE_MS}ms ease`,
        }}
      >
        {items.map((item, i) => (
          <Link
            key={item.slug}
            className="tk"
            href={`/news/${item.slug}/`}
            tabIndex={i === index ? undefined : -1}
            aria-hidden={i === index ? undefined : true}
          >
            <i className="tk-sep" aria-hidden />
            <span className="tk-t">{item.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

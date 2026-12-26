"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

const KEY = "mm.strip.phase.v1";

type Item = { slug: string; title: string };

/**
 * The moving line. Its position is remembered between pages: the reader leaves
 * mid-loop and the next page picks up from there instead of starting over on
 * the same headline, which is what made the strip feel repetitive.
 */
export default function StripTicker({ items, seconds }: { items: Item[]; seconds: number }) {
  const track = useRef<HTMLDivElement>(null);
  const started = useRef(0);
  const from = useRef(0);
  const loop = Math.max(1000, seconds * 1000);

  useEffect(() => {
    // Where the line should be right now, independent of when this page
    // loaded, so a full reload continues the motion instead of restarting it.
    const phase = ((Date.now() / 1000) % (loop / 1000)) * 1000;
    from.current = phase;
    if (track.current) track.current.style.animationDelay = `-${phase}ms`;
    started.current = performance.now();

    const save = () => {
      const elapsed = (performance.now() - started.current + from.current) % loop;
      // A small step forward, so a reader who clicks quickly still meets a new
      // headline on the next page.
      const next = Math.round((elapsed + 1500) % loop);
      try {
        window.localStorage.setItem(KEY, String(next));
      } catch {
        /* private mode: the strip simply starts fresh */
      }
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") save();
    };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [loop]);

  const run = [...items, ...items];

  return (
    <div className="ticker">
      <div ref={track} className="ticker-track" style={{ animationDuration: `${seconds}s` }}>
        {run.map((item, index) => (
          <Link
            key={`${item.slug}-${index}`}
            className="tk"
            href={`/news/${item.slug}/`}
            tabIndex={index < items.length ? undefined : -1}
            aria-hidden={index < items.length ? undefined : true}
          >
            <i className="tk-sep" aria-hidden />
            <span className="tk-t">{item.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

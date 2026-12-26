"use client";

import { useEffect, useState } from "react";
import { SITE } from "@/lib/site";
import { namesOutlet } from "@/lib/outlets";

type WireItem = {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  publishedAt: string | null;
  section?: string;
  status?: string;
  ai?: { headline: string; summary: string; section: string };
};

// Approved items from the automatic collector, shown inside a section.
// The data file is read in the browser, so a newly published item shows up
// without waiting for a rebuild, and a rejected one disappears the same way.
export default function WireFeed({
  slug,
  limit = 6,
  heading = "آخر الوارد",
  exclude = [],
}: {
  slug?: string;
  limit?: number;
  heading?: string;
  /** stories already shown above, so the same headline never appears twice */
  exclude?: string[];
}) {
  const [items, setItems] = useState<WireItem[] | null>(null);
  // Work out the site root from the address itself: the build-time base path is
  // not always present in the browser bundle.
  const [base] = useState(() =>
    typeof window === "undefined"
      ? SITE.basePath || ""
      : SITE.basePath || (window.location.pathname.startsWith("/metro-masr") ? "/metro-masr/preview" : "")
  );

  useEffect(() => {
    let alive = true;
    fetch(`${base}/wire/items.json`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const all: WireItem[] = (d.items ?? [])
          .filter((i: WireItem) => i.status === "approved")
          .filter((i: WireItem) => !namesOutlet(`${i.ai?.headline ?? i.title} ${i.ai?.summary ?? ""}`));
        const skip = new Set(exclude);
        const list = (slug ? all.filter((i) => (i.section ?? i.ai?.section ?? "") === slug) : all)
          .filter((i) => !skip.has(i.id));
        setItems(
          list
            .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
            .slice(0, limit)
        );
      })
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [slug, limit, exclude.join(","), base]);

  if (!items || items.length === 0) return null;

  return (
    <section className="wirefeed">
      <div className="pagehead" style={{ borderBottomWidth: 1, marginTop: 18 }}>
        <h1 style={{ fontSize: 20 }}>{heading}</h1>
      </div>
      <ul>
        {items.map((it) => (
          <li key={it.id}>
            <a href={`${base}/news/${it.id}/`}>
              <b>{it.ai?.headline || it.title}</b>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "./icons";
import SearchForm from "./SearchForm";
import { SECTION_MAP, NAV_SLUGS } from "@/lib/sections";

export default function NavBar({ counts = {} }: { counts?: Record<string, number> }) {
  const pathname = usePathname();
  // a nav item that opens an empty section reads as a broken site
  const items = NAV_SLUGS.filter((slug) => slug === "breaking" || (counts[slug] ?? 0) > 0);

  return (
    <nav className="nav" aria-label="أقسام الموقع">
      <div className="wrap in">
        <div className="items">
          <Link href="/" className={pathname === "/" ? "on" : ""} aria-current={pathname === "/" ? "page" : undefined}>
            <Home size={14} />
            الرئيسية
          </Link>
          {items.map((slug) => {
            const s = SECTION_MAP[slug];
            const href = `/section/${s.slug}/`;
            const active = pathname === href || pathname === href.slice(0, -1);
            return (
              <Link
                key={s.slug}
                href={href}
                className={[active ? "on" : "", s.slug === "breaking" ? "alert" : ""].filter(Boolean).join(" ")}
                aria-current={active ? "page" : undefined}
              >
                {s.label}
              </Link>
            );
          })}
        </div>

        <SearchForm variant="nav" />
      </div>
    </nav>
  );
}

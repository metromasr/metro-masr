"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "./icons";
import SearchForm from "./SearchForm";
import { SECTIONS } from "@/lib/sections";

export default function NavBar() {
  const pathname = usePathname() ?? "/";
  const current = pathname.replace(/\/$/, "") || "/";

  return (
    <nav className="nav" aria-label="أقسام الموقع">
      <div className="wrap in">
        <div className="items">
          <Link href="/" className={current === "/" ? "on" : ""} aria-current={current === "/" ? "page" : undefined}>
            <Home size={14} />
            الرئيسية
          </Link>
          {SECTIONS.map((s) => {
            const href = `/section/${s.slug}/`;
            const active = current === `/section/${s.slug}`;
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
          <Link href="/metro/" className={current === "/metro" ? "on" : ""}>خريطة المترو</Link>
          <Link href="/wire/" className={current === "/wire" ? "on" : ""}>من المصادر</Link>
        </div>

        <SearchForm variant="nav" />
      </div>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search } from "./icons";
import { navItems } from "@/lib/data";

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="nav" aria-label="أقسام الموقع">
      <div className="wrap in">
        <div className="items">
          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={[active ? "on" : "", item.alert ? "alert" : ""].filter(Boolean).join(" ")}
                aria-current={active ? "page" : undefined}
              >
                {item.home ? <Home size={14} /> : null}
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="search">
          <span className="si">
            <Search size={13} />
          </span>
          <input type="search" placeholder="ابحث في الموقع..." aria-label="ابحث في الموقع" />
        </div>
      </div>
    </nav>
  );
}

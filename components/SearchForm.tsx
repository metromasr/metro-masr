"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "./icons";

export default function SearchForm({
  initial = "",
  variant = "nav",
}: {
  initial?: string;
  variant?: "nav" | "page";
}) {
  const [q, setQ] = useState(initial);
  const router = useRouter();

  return (
    <form
      className={variant === "nav" ? "search" : "searchbar"}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const term = q.trim();
        router.push(term ? `/search/?q=${encodeURIComponent(term)}` : "/search/");
      }}
    >
      {variant === "nav" ? (
        <span className="si">
          <Search size={13} />
        </span>
      ) : null}
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={variant === "nav" ? "ابحث في الموقع..." : "ابحث في الأخبار والأقسام..."}
        aria-label="ابحث في الموقع"
      />
      {variant === "page" ? <button type="submit">بحث</button> : null}
    </form>
  );
}

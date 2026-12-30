"use client";

import Link from "next/link";

import { useState } from "react";
import { Mail } from "./icons";

export default function NewsletterBox() {
  const [email, setEmail] = useState("");
  const [asked, setAsked] = useState(false);
  const [error, setError] = useState("");

  return (
    <section className="news dark">
      <div className="hd">
        <Mail size={15} />
        <span>اشترك في نشرتنا البريدية</span>
      </div>
      <p>ليصلك كل جديد أولًا بأول</p>

      {asked ? (
        <p className="ok">
          خدمة النشرة لسه مفتوحة. اكتب لنا على{" "}
          <Link href="/about/#contact">صفحة التواصل</Link> وهنضيفك أول ما تفتح.
        </p>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const clean = email.trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
              setError("اكتب بريدًا إلكترونيًا صحيحًا");
              return;
            }
            setError("");
            setAsked(true);
          }}
        >
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="أدخل بريدك الإلكتروني"
            aria-label="بريدك الإلكتروني"
            required
          />
          <button type="submit">اشترك الآن</button>
          {error ? <p className="err">{error}</p> : null}
        </form>
      )}
    </section>
  );
}

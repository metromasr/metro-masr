"use client";

import { useState } from "react";
import { Mail } from "./icons";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  return (
    <section className="news">
      <div className="hd">
        <Mail size={15} />
        <span>اشترك في نشرتنا البريدية</span>
      </div>
      <p>ليصلك كل جديد أولًا بأول، ملخص يومي على بريدك.</p>
      {done ? (
        <div className="ok">تم تسجيل بريدك — شكرًا لاشتراكك.</div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!email.includes("@")) return;
            setDone(true);
          }}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="أدخل بريدك الإلكتروني"
            aria-label="بريدك الإلكتروني"
          />
          <button type="submit">اشترك الآن</button>
        </form>
      )}
    </section>
  );
}

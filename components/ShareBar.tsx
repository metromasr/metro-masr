"use client";

import { useState } from "react";
import { Facebook, Link2, XSocial } from "./icons";

export default function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;

  return (
    <div className="share">
      <span>شارك الخبر:</span>
      <a
        href={`https://wa.me/?text=${enc(`${title} ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة على واتساب"
        title="واتساب"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2m0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 0 1 12 3.8m-3.1 4c-.2 0-.5.1-.7.4-.2.3-.8.9-.8 2s.7 2.3.8 2.5c.1.2 1.4 2.3 3.5 3.1 1.7.7 2.1.6 2.5.5.4 0 1.2-.5 1.4-1s.2-.9.2-1l-.3-.2-1.6-.8c-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-.9-.3-1.7-1s-1.2-1.5-1.3-1.7c-.1-.2 0-.3.1-.4l.4-.5.2-.4v-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4z" />
        </svg>
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة على إكس"
        title="إكس"
      >
        <XSocial size={14} />
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة على فيسبوك"
        title="فيسبوك"
      >
        <Facebook size={14} />
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            window.prompt("انسخ الرابط:", url);
          }
        }}
        aria-label="نسخ رابط الخبر"
        title="نسخ الرابط"
      >
        <Link2 size={14} />
      </button>
      {copied ? <span className="copied">تم نسخ الرابط</span> : null}
    </div>
  );
}

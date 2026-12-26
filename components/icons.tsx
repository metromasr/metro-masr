type P = { size?: number; className?: string };

const base = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true,
});

export const Home = ({ size = 15, className }: P) => (
  <svg {...base(size, className)}><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V21h13V9.5" /></svg>
);

export const Bolt = ({ size = 14, className }: P) => (
  <svg {...base(size, className)} fill="currentColor" stroke="none"><path d="M13 2 4.5 13.5H11l-1 8.5 9-12h-6.5z" /></svg>
);

export const Clock = ({ size = 15, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5l3.2 2" />
  </svg>
);

export const Chart = ({ size = 15, className }: P) => (
  <svg {...base(size, className)}><path d="M4 20V9" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></svg>
);

export const Mail = ({ size = 15, className }: P) => (
  <svg {...base(size, className)}><rect x="2.5" y="4.5" width="19" height="15" rx="1.5" /><path d="m3 6 9 7 9-7" /></svg>
);

export const Search = ({ size = 14, className }: P) => (
  <svg {...base(size, className)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
);

export const Calendar = ({ size = 13, className }: P) => (
  <svg {...base(size, className)}><rect x="3" y="5" width="18" height="16" rx="1.5" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
);

export const Cloud = ({ size = 16, className }: P) => (
  <svg {...base(size, className)}><path d="M7 18h10a4 4 0 0 0 .4-8A6 6 0 0 0 6 11.5 3.5 3.5 0 0 0 7 18Z" /></svg>
);

export const ArrowLeft = ({ size = 13, className }: P) => (
  <svg {...base(size, className)}><path d="M19 12H5" /><path d="m12 5-7 7 7 7" /></svg>
);

export const ChevronRight = ({ size = 13, className }: P) => (
  <svg {...base(size, className)}><path d="m9 5 7 7-7 7" /></svg>
);

export const ChevronLeft = ({ size = 13, className }: P) => (
  <svg {...base(size, className)}><path d="m15 5-7 7 7 7" /></svg>
);

export const Ball = ({ size = 15, className }: P) => (
  <svg {...base(size, className)}><circle cx="12" cy="12" r="9" /><path d="m12 7 4 3-1.5 5h-5L8 10z" /><path d="M12 3v4M4.5 9.5 8 10M19.5 9.5 16 10M7 19l2.5-4M17 19l-2.5-4" /></svg>
);

export const Coins = ({ size = 15, className }: P) => (
  <svg {...base(size, className)}><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6" /><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></svg>
);

export const Chip = ({ size = 15, className }: P) => (
  <svg {...base(size, className)}><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /><path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21" /></svg>
);

const social = (d: string) => ({ size = 12, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d={d} />
  </svg>
);

export const Facebook = social("M13.5 22v-8h2.8l.4-3.2h-3.2V8.7c0-.9.3-1.5 1.6-1.5h1.7V4.3c-.3 0-1.4-.1-2.6-.1-2.6 0-4.3 1.6-4.3 4.4v2.2H7v3.2h2.9v8z");
export const XSocial = social("M17.5 3h3l-6.6 7.5L21.8 21h-5.9l-4.2-5.6L6.7 21H3.6l7-8L2.6 3h6l3.8 5.1zm-1 16h1.6L7.1 4.6H5.4z");
export const Youtube = social("M22 12s0-3.2-.4-4.7c-.2-.8-.9-1.5-1.7-1.7C18.3 5.2 12 5.2 12 5.2s-6.3 0-7.9.4c-.8.2-1.5.9-1.7 1.7C2 8.8 2 12 2 12s0 3.2.4 4.7c.2.8.9 1.5 1.7 1.7 1.6.4 7.9.4 7.9.4s6.3 0 7.9-.4c.8-.2 1.5-.9 1.7-1.7.4-1.5.4-4.7.4-4.7M10 15.5v-7l6 3.5z");
export const Instagram = social("M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.3 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.3-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.3-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2m0 5.3A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5m0 7.4A2.9 2.9 0 1 1 14.9 12 2.9 2.9 0 0 1 12 14.9m5.8-7.6a1.05 1.05 0 1 1-1.05-1.05 1.05 1.05 0 0 1 1.05 1.05");
export const Tiktok = social("M16.6 2h-3v13.2a2.6 2.6 0 1 1-2.2-2.6V9.5a5.7 5.7 0 1 0 5.2 5.7V8.7a6.6 6.6 0 0 0 3.9 1.2V6.8a3.7 3.7 0 0 1-3.9-3.5z");

export const Link2 = ({ size = 14, className }: P) => (
  <svg {...base(size, className)}><path d="M9.5 14.5 14.5 9.5" /><path d="M11 6.5 12.6 4.9a3.6 3.6 0 0 1 5.1 5.1L16.1 11.6" /><path d="M13 17.5 11.4 19.1a3.6 3.6 0 0 1-5.1-5.1L7.9 12.4" /></svg>
);

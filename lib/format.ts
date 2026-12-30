const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(input: string | number) {
  return String(input).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

const dateFmt = new Intl.DateTimeFormat("ar-EG", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Cairo",
});

const shortDateFmt = new Intl.DateTimeFormat("ar-EG", {
  day: "numeric",
  month: "long",
  timeZone: "Africa/Cairo",
});

// A reader in Cairo wants ١:٢٨ م, not 13:28: twelve-hour Arabic, Cairo time.
const timeFmt = new Intl.DateTimeFormat("ar-EG", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Africa/Cairo",
});

export function formatDate(iso: string) {
  return dateFmt.format(new Date(iso));
}

export function formatShortDate(iso: string) {
  return shortDateFmt.format(new Date(iso));
}

export function formatTime(iso: string) {
  return timeFmt.format(new Date(iso));
}

/** "٢٦ ديسمبر — ٠٣:١٢" : the stamp used under a headline. */
export function stamp(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${formatShortDate(iso)} — ${formatTime(iso)}`;
}

export function readingMinutes(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

/** Loose Arabic normalisation so a search ignores hamza forms, taa marbuta and diacritics. */
export function normalizeArabic(text: string) {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[\u200E\u200F\u061C]/g, "")
    .toLowerCase()
    .trim();
}

export function relativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${toArabicDigits(Math.max(mins, 1))} دقيقة`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${toArabicDigits(hours)} ساعة`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${toArabicDigits(days)} يوم`;
  return formatDate(iso);
}

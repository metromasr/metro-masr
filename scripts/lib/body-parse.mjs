// The article-body parser, shared by the plain fetcher and the browser retry.
// Copied verbatim from scripts/extract-bodies.mjs on 27 Dec 2026 so both paths
// read a page the same way; extract-bodies.mjs still carries its own copy and is
// left untouched.

const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));

const strip = (html) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const NOISE =
  /(اشترك|تابعنا|اقرأ أيضا|اقرأ أيضاً|اقرأ المزيد|شارك|تعليقات|cookie|الكوكيز|جميع الحقوق|حقوق النشر|إعلان|للإعلان|تحميل التطبيق|النشرة البريدية|©|وقت القراءة|المزيد من التفاصيل|الملخص|حفظ|رابط|متابعة|تتابع|1x|\d+:\d{2}|فيديو|شاهد|تصوير:)/i;

const looksLikeProse = (p, title) => {
  if (p.length < 70) return false;
  if (NOISE.test(p)) return false;
  if (title && (p.includes(title) || title.includes(p))) return false;
  return /[.!؟:؛]/.test(p) || p.length > 140;
};

export function fromJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    try {
      const parsed = JSON.parse(b[1].trim());
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const node of list) {
        const body = node?.articleBody;
        if (typeof body === "string" && body.trim().length > 200) {
          return body
            .split(/\n{2,}|(?<=[.!؟])\s{2,}/)
            .map((p) => p.replace(/\s+/g, " ").trim())
            .filter((p) => p.length > 40);
        }
      }
    } catch {}
  }
  return null;
}

export function fromParagraphs(html, title, strict = true) {
  let scope = html;
  const article = html.match(/<article[\s\S]*?<\/article>/i);
  if (article) scope = article[0];
  else {
    const main = html.match(/<main[\s\S]*?<\/main>/i);
    if (main) scope = main[0];
  }
  const paras = [...scope.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => strip(m[1]));
  const seen = new Set();
  return paras.filter((p) => {
    if (seen.has(p)) return false;
    if (strict ? !looksLikeProse(p, title) : p.length < 60 || NOISE.test(p)) return false;
    seen.add(p);
    return true;
  });
}

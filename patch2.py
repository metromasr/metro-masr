def patch(path, subs):
    s = open(path).read()
    for old, new in subs:
        if old not in s:
            print('MISS', path, '->', old[:70])
            continue
        s = s.replace(old, new, 1)
    open(path, 'w').write(s)
    print('patched', path)

# staging pages are never indexed
patch('app/layout.tsx', [
    ('import { SITE, absolute } from "@/lib/site";',
     'import { SITE, absolute } from "@/lib/site";\nimport { robotsMeta } from "@/lib/seo";'),
    ('  robots: { index: true, follow: true },',
     '  robots: robotsMeta(),'),
])

patch('app/news/[slug]/page.tsx', [
    ('import { srcSet } from "@/lib/img";',
     'import { srcSet } from "@/lib/img";\nimport { robotsMeta } from "@/lib/seo";'),
    ('    robots: { index: true, follow: true },',
     '    robots: robotsMeta(),'),
])

patch('app/section/[slug]/page.tsx', [
    ('    alternates: { canonical: absolute(`/section/${section.slug}/`) },',
     '    // the breaking section has its own designed front at /breaking/\n    alternates: { canonical: absolute(section.slug === "breaking" ? "/breaking/" : `/section/${section.slug}/`) },'),
])

# the 404 page must not be indexed
patch('app/not-found.tsx', [
    ('import Link from "next/link";',
     'import type { Metadata } from "next";\nimport Link from "next/link";'),
    ('export default function NotFound() {',
     'export const metadata: Metadata = {\n  title: "الصفحة غير موجودة | مترو مصر",\n  robots: { index: false, follow: false },\n};\n\nexport default function NotFound() {'),
])

# robots.txt keeps crawlers out of the staging copy
patch('app/robots.ts', [
    ('    rules: [{ userAgent: "*", allow: "/", disallow: ["/search/"] }],',
     '    rules: [{ userAgent: "*", allow: "/", disallow: ["/search/", "/test/"] }],'),
])

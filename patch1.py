import re

def patch(path, subs):
    s = open(path).read()
    for old, new in subs:
        if old not in s:
            print('MISS in', path, '->', old[:60])
            continue
        s = s.replace(old, new, 1)
    open(path, 'w').write(s)
    print('patched', path)

# 1. ArticleCard: lazy, responsive
patch('components/ArticleCard.tsx', [
    ('import { asset } from "@/lib/asset";',
     'import { asset } from "@/lib/asset";\nimport { srcSet } from "@/lib/img";'),
    ('<img src={asset(picture)} alt={article.imageAlt} loading="lazy" />',
     '<img src={asset(picture)} srcSet={srcSet(picture)} sizes="(max-width: 640px) 100vw, 320px" alt={article.imageAlt} loading="lazy" decoding="async" />'),
])

# 2. LeadStory: above the fold, so eager and high priority, but still responsive
patch('components/LeadStory.tsx', [
    ('import { asset } from "@/lib/asset";',
     'import { asset } from "@/lib/asset";\nimport { srcSet } from "@/lib/img";'),
    ('<img src={asset(s.image ?? s.standIn)} alt={s.imageAlt} />',
     '<img src={asset(s.image ?? s.standIn)} srcSet={srcSet(s.image)} sizes="(max-width: 900px) 100vw, 760px" alt={s.imageAlt} fetchPriority="high" decoding="async" />'),
])

# 3. SectionCards
patch('components/SectionCards.tsx', [
    ('import { asset } from "@/lib/asset";',
     'import { asset } from "@/lib/asset";\nimport { srcSet } from "@/lib/img";'),
    ('<img src={asset(article.image ?? article.standIn)} alt={article.imageAlt} loading="lazy" />',
     '<img src={asset(article.image ?? article.standIn)} srcSet={srcSet(article.image)} sizes="(max-width: 640px) 100vw, 400px" alt={article.imageAlt} loading="lazy" decoding="async" />'),
])

# 4. Promo: the fixed feature picture
patch('components/Promo.tsx', [
    ('import { asset } from "@/lib/asset";',
     'import { asset } from "@/lib/asset";\nimport { staticSrcSet } from "@/lib/img";'),
    ('<img src={asset("/img/pyramids.jpg")} alt="أهرامات الجيزة" />',
     '<img src={asset("/img/pyramids.jpg")} srcSet={staticSrcSet("/img/pyramids.jpg")} sizes="(max-width: 900px) 100vw, 420px" alt="أهرامات الجيزة" loading="lazy" decoding="async" />'),
])

# 5. Article page hero
patch('app/news/[slug]/page.tsx', [
    ('import { asset } from "@/lib/asset";',
     'import { asset } from "@/lib/asset";\nimport { srcSet } from "@/lib/img";'),
    ('<img src={asset(article.image)} alt={article.imageAlt} />',
     '<img src={asset(article.image)} srcSet={srcSet(article.image)} sizes="(max-width: 900px) 100vw, 820px" alt={article.imageAlt} fetchPriority="high" decoding="async" />'),
])

# 6. most-read page thumbnails stay tiny but get decoding hints
patch('app/most-read/page.tsx', [
    ('<img src={asset(a.image)} alt={a.imageAlt} loading="lazy" />',
     '<img src={asset(a.image)} srcSet={srcSet(a.image)} sizes="120px" alt={a.imageAlt} loading="lazy" decoding="async" />'),
])

# 7. MostRead rail
patch('components/MostRead.tsx', [
    ('import { asset } from "@/lib/asset";',
     'import { asset } from "@/lib/asset";\nimport { srcSet } from "@/lib/img";'),
    ('<img src={asset(item.image)} alt={item.imageAlt || item.title} loading="lazy" />',
     '<img src={asset(item.image)} srcSet={srcSet(item.image)} sizes="64px" alt={item.imageAlt || item.title} loading="lazy" decoding="async" />'),
])

# 8. SEO: article pages stay indexable even before the body lands, and the share
#    card should be the big one
patch('app/news/[slug]/page.tsx', [
    ('    robots: a.dek ? { index: true, follow: true } : { index: false, follow: true },',
     '    robots: { index: true, follow: true },'),
    ('    twitter: { card: "summary", title: a.title, description },',
     '    twitter: { card: "summary_large_image", title: a.title, description, images: [absolute(a.image ?? "/og.jpg")] },'),
])

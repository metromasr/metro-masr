export type SectionSlug =
  | "masr"
  | "breaking"
  | "economy"
  | "politics"
  | "sports"
  | "tech"
  | "governorates"
  | "world"
  | "culture"
  | "misc"
  | "transport"
  | "metro";

export type Section = {
  slug: SectionSlug;
  label: string;
  description: string;
  /** Short label used inside dense lists. */
  short?: string;
};

export const SECTIONS: Section[] = [
  { slug: "masr", label: "مصر", description: "أخبار مصر اليوم: الداخل، المشروعات القومية، والخدمات." },
  { slug: "breaking", label: "أخبار عاجلة", short: "عاجل", description: "آخر الأخبار العاجلة لحظة بلحظة." },
  { slug: "economy", label: "اقتصاد", description: "الاقتصاد المصري: الأسواق، الاستثمار، الطاقة والبنوك." },
  { slug: "politics", label: "سياسة", description: "الشأن السياسي المصري والعلاقات الخارجية." },
  { slug: "sports", label: "رياضة", description: "كرة القدم المصرية، المنتخبات، والبطولات." },
  { slug: "tech", label: "تكنولوجيا", description: "التقنية في مصر والعالم: البنية الرقمية والأجهزة." },
  { slug: "governorates", label: "محافظات", description: "أخبار المحافظات والمدن المصرية." },
  { slug: "world", label: "عالم", description: "أخبار العالم وتأثيرها على المنطقة." },
  { slug: "culture", label: "ثقافة وفن", description: "السينما، المعارض، الكتب والمهرجانات." },
  { slug: "misc", label: "منوعات", description: "قصص خفيفة وموضوعات متنوعة." },
  { slug: "transport", label: "النقل والمواصلات", description: "القطار الكهربائي، المونوريل، الطرق والسكك الحديدية." },
  { slug: "metro", label: "مترو الأنفاق", description: "خطوط المترو والمحطات والتوسعات الجديدة." },
];

export const SECTION_MAP: Record<string, Section> = Object.fromEntries(
  SECTIONS.map((s) => [s.slug, s])
);

export function sectionLabel(slug: string) {
  return SECTION_MAP[slug]?.label ?? "منوعات";
}

export function sectionShort(slug: string) {
  return SECTION_MAP[slug]?.short ?? sectionLabel(slug);
}

export function isSectionSlug(slug: string): slug is SectionSlug {
  return Boolean(SECTION_MAP[slug]);
}

/** The order the mockup uses in the top navigation. */
export const NAV_SLUGS: SectionSlug[] = [
  "masr",
  "politics",
  "economy",
  "sports",
  "tech",
  "misc",
  "culture",
  "world",
  "governorates",
  "breaking",
];

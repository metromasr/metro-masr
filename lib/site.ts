export const SITE = {
  name: "مترو مصر",
  latin: "Metro Masr",
  tagline: "أخبار مصر .. أسرع وأقرب لك",
  description:
    "مترو مصر: صحيفة إلكترونية مصرية على مدار الساعة — أخبار مصر والعالم، الاقتصاد، السياسة، الرياضة، التكنولوجيا، النقل ومترو الأنفاق.",
  locale: "ar_EG",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  origin: "https://metromasr.github.io",
  get url() {
    return `${this.origin}${this.basePath}/`;
  },
};

/** True on the staging copy at /test/ only. A change that is not approved for
 *  the live root is rendered behind this flag, so the live site keeps the build
 *  it has until the word comes. */
export const STAGED = SITE.basePath.endsWith("/test");

export function absolute(path: string) {
  return `${SITE.origin}${SITE.basePath}${path}`;
}

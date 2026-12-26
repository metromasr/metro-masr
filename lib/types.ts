export type Article = {
  slug: string;
  section: string;
  title: string;
  titleRed?: string;
  dek: string;
  author: string;
  publishedAt: string;
  readingMinutes: number;
  /** The item's own image, or null when the source carried none. */
  image: string | null;
  /** Illustrative picture for this section, used by the lead and the section cards only. */
  standIn: string;
  imageAlt: string;
  imageCredit: string;
  tags: string[];
  body: string[];
  bodyFrom?: string;
  featured?: boolean;
  breaking?: boolean;
  /** The outlet the headline came from, and its own page. */
  source: string;
  url: string;
};

export type Article = {
  slug: string;
  section: string;
  title: string;
  titleRed?: string;
  dek: string;
  author: string;
  publishedAt: string;
  readingMinutes: number;
  image: string;
  imageAlt: string;
  imageCredit: string;
  tags: string[];
  body: string[];
  featured?: boolean;
  breaking?: boolean;
  /** The outlet the headline came from, and its own page. */
  source: string;
  url: string;
};

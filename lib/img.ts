import { asset } from "./asset";

/**
 * Story pictures are stored twice: the full-size photo the collector saved and
 * a 640px-wide copy that scripts/optimize-images.mjs writes next to it. Phones
 * get the small one, so a 1 MB photo never lands on a phone that needs 60 KB.
 */
export function srcSet(picture: string | null | undefined): string | undefined {
  if (!picture || !/\.jpe?g$/i.test(picture)) return undefined;
  const small = picture.replace(/\.jpe?g$/i, "-640.jpg");
  return `${asset(picture)} 1280w, ${asset(small)} 640w`;
}

/** Same two sizes for the fixed pictures that ship in public/img. */
export function staticSrcSet(picture: string): string | undefined {
  if (!/\.jpe?g$/i.test(picture)) return undefined;
  const small = picture.replace(/\.jpe?g$/i, "-640.jpg");
  return `${asset(picture)} 1280w, ${asset(small)} 640w`;
}

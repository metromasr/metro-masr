import { SITE } from "./site";

/**
 * The /test/ path publishes the same stories as the live root, so it must never
 * be indexed: two identical pages competing in search is a duplicate. The build
 * that runs with the test base path marks every page noindex.
 */
export const isStaging = SITE.basePath.endsWith("/test");

export function robotsMeta() {
  if (isStaging) return { index: false, follow: false };
  return { index: true, follow: true };
}

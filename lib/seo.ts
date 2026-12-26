import { SITE } from "./site";

/**
 * The /test/ path publishes the same stories as the live root, so it must never
 * be indexed: two identical pages competing in search is a duplicate. The build
 * that runs with the test base path marks every page noindex.
 */
export const isStaging = SITE.basePath.endsWith("/test");

export function robotsMeta(extra?: { index?: boolean; follow?: boolean }) {
  if (isStaging) return { index: false, follow: false };
  return { index: extra?.index ?? true, follow: extra?.follow ?? true };
}

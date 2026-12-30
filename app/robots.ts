import type { MetadataRoute } from "next";

export const dynamic = "force-static";
import { SITE, absolute } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/search/", "/test/"] }],
    sitemap: absolute("/sitemap.xml"),
    host: SITE.origin,
  };
}

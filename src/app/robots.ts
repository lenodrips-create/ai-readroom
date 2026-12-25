import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

/** AI crawlers are welcome: the same rules apply to every user agent.
 *  Admin pages are left out on purpose: this file is public, and those pages are already marked noindex. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/account", "/auth/", "/login", "/signup", "/api/suggest", "/random", "/*/edit$", "/*/report$", "/*/compare"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

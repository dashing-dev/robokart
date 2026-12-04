import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private or transactional areas, and verification results, must not be indexed.
        disallow: ["/account", "/cart", "/checkout", "/verify", "/login"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

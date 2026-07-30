import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/**
 * Authenticated surfaces are disallowed for crawl budget, not for security —
 * `robots.txt` is a request, not an access control. Those routes are protected
 * by the guards in `src/lib/auth/guards.ts`.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/dashboard/", "/sign-in", "/verify-request", "/auth-error"],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}

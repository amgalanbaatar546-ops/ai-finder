import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/**
 * Sitemap.
 *
 * Static routes only for now. Once products are indexable (Phase 3), this
 * becomes a paginated sitemap index generated from the database — a single
 * sitemap is capped at 50,000 URLs, and product catalogues cross that line
 * faster than anyone expects.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    { url: siteConfig.url, lastModified, changeFrequency: "weekly", priority: 1 },
    {
      url: `${siteConfig.url}/legal/terms`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteConfig.url}/legal/privacy`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}

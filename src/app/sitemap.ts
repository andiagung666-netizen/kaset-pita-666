import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/lib/env";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { routing } from "@/i18n/routing";

export default function sitemap(): MetadataRoute.Sitemap {
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const staticPaths = [
    "",
    "/shop",
    "/genres",
    "/new-arrivals",
    "/rare-finds",
    "/editorial",
    "/about",
    "/contact",
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
    for (const path of staticPaths) {
      entries.push({
        url: `${NEXT_PUBLIC_SITE_URL}${prefix}${path || "/"}`,
        changeFrequency: "weekly",
        priority: path === "" ? 1.0 : 0.8,
      });
    }

    for (const product of SAMPLE_CASSETTES) {
      entries.push({
        url: `${NEXT_PUBLIC_SITE_URL}${prefix}/product/${product.slug}`,
        changeFrequency: "daily",
        priority: 0.9,
      });
    }
  }

  return entries;
}

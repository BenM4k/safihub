import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/app-url";
import { getCachedCustomerHousesBaseData } from "@/lib/cached-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();

  // Fetch cached houses BEFORE reading current wall-clock time so "use cache"
  // runs inside the prerender window without triggering HANGING_PROMISE_REJECTION.
  let houseSlugs: string[] = [];
  try {
    const pageData = await getCachedCustomerHousesBaseData();
    if (pageData && Array.isArray(pageData.houses)) {
      houseSlugs = pageData.houses.map((house) => house.slug);
    }
  } catch (error) {
    console.error("[sitemap] Failed to fetch dynamic houses for sitemap:", error);
  }

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/houses`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/coverage`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/partners/apply`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/track`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/security`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/consent`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const houseRoutes: MetadataRoute.Sitemap = houseSlugs.map((slug) => ({
    url: `${baseUrl}/houses/${slug}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...houseRoutes];
}

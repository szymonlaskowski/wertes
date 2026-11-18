import type { MetadataRoute } from "next";
import { isLiveShop, siteUrl } from "@/lib/site-url";
import { generateSitemaps } from "./sitemap";

const PRIVATE_PATHS = ["/kasa/", "/konto/", "/zamowienie/", "/szukaj/", "/podglad/", "/sklep-api/"];

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!isLiveShop) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const sitemaps = await generateSitemaps();
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: sitemaps.map((sitemap) => `${siteUrl}/sitemap/${sitemap.id}.xml`),
  };
}

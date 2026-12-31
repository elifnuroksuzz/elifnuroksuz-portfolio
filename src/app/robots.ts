import type { MetadataRoute } from "next";
import { getStored } from "@/lib/store";

export const revalidate = 86400;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { content } = await getStored();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/admin" },
    sitemap: new URL("/sitemap.xml", content.seo.siteUrl).toString(),
  };
}

import type { MetadataRoute } from "next";
import { getStored } from "@/lib/store";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { content, updatedAt } = await getStored();
  return [{ url: new URL("/", content.seo.siteUrl).toString(), lastModified: updatedAt ? new Date(updatedAt) : undefined }];
}

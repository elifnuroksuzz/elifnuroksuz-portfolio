import type { Metadata, Viewport } from "next";
import { Site } from "@/components/site/Site";
import { getStored } from "@/lib/store";
import { personJsonLd } from "@/lib/jsonld";
import "../site.css";

// Kaydedince sayfa hemen yenilenir; günlük yenileme "Bugün" çizgisini ilerletir.
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getStored();
  const { seo, profile } = content;
  return {
    title: seo.title,
    description: seo.description,
    authors: [{ name: profile.name, url: seo.siteUrl }],
    alternates: { canonical: "/" },
    openGraph: { type: "profile", locale: "tr_TR", url: "/", siteName: profile.name, title: seo.title, description: seo.description },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function Page() {
  const { content } = await getStored();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personJsonLd(content) }} />
      <Site content={content} today={new Date()} />
    </>
  );
}

import type { Content } from "@/content/schema";
import { isExternal } from "./url";

/** Arama motorları için kişi bilgisi. Yalnızca sayfada görünen kayıtları içerir. */
export function personJsonLd(content: Content): string {
  const { profile, contact, seo } = content;
  const absolute = (path: string) => new URL(path, seo.siteUrl).toString();
  const current = content.experience.find((item) => item.visible && item.ongoing && item.company);
  const schools = [...new Set(content.education.filter((item) => item.visible && item.school).map((item) => item.school))];

  const data = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: seo.siteUrl,
    inLanguage: "tr",
    mainEntity: {
      "@type": "Person",
      name: profile.name,
      url: seo.siteUrl,
      jobTitle: current?.role || profile.role || undefined,
      description: seo.description,
      image: profile.photo ? absolute(profile.photo) : undefined,
      email: contact.email ? `mailto:${contact.email}` : undefined,
      worksFor: current ? { "@type": "Organization", name: current.company } : undefined,
      alumniOf: schools.map((name) => ({ "@type": "CollegeOrUniversity", name })),
      knowsAbout: content.skills.filter((group) => group.visible).flatMap((group) => group.items),
      sameAs: contact.links.filter((link) => link.visible && isExternal(link.url)).map((link) => link.url),
    },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

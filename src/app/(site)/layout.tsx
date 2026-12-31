import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getStored } from "@/lib/store";

// Paylaşım görselinin tam adresi bu katmanda belli olmalı.
export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getStored();
  return { metadataBase: new URL(content.seo.siteUrl) };
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return children;
}

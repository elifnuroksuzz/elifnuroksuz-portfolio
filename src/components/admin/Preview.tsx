"use client";

import { useEffect, useState } from "react";
import { Site } from "@/components/site/Site";
import type { Content } from "@/content/schema";

export type PreviewMessage = { type: "content"; content: Content } | { type: "scroll"; id: string };

/** Panelin gönderdiği, henüz yayınlanmamış içeriği sitenin kendi bileşeniyle çizer. */
export function Preview() {
  const [content, setContent] = useState<Content | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data.type === "content") setContent(event.data.content);
      if (event.data.type === "scroll") document.getElementById(event.data.id)?.scrollIntoView({ block: "start" });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!content) return null;
  return (
    // Önizlemede dış bağlantılar açılmaz, sayfa içi bağlantılar çalışır.
    <div
      onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest("a");
        if (link && !link.getAttribute("href")?.startsWith("#")) event.preventDefault();
      }}
    >
      <Site content={content} today={new Date()} />
    </div>
  );
}

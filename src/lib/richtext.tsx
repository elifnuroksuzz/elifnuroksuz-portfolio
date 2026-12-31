import { Fragment, type ReactNode } from "react";
import { isExternal, isSafeUrl } from "./url";

/** Metin alanlarında yalnızca **kalın** ve [yazı](adres) biçimleri desteklenir. */
export function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(part);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link?.[2] && isSafeUrl(link[2])) {
      return (
        <a key={index} href={link[2]} {...(isExternal(link[2]) ? { target: "_blank", rel: "noopener" } : {})}>
          {link[1]}
        </a>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

export function Paragraphs({ text, className }: { text: string; className?: string }) {
  const blocks = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  return blocks.map((block, index) => (
    <p key={index} className={className}>
      {inline(block)}
    </p>
  ));
}

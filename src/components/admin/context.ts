"use client";

import { createContext, useContext } from "react";
import type { Path } from "@/content/edit";

export type EditorApi = {
  get: (path: Path) => unknown;
  /** Yazı gibi sürekli değişiklikler. */
  set: (path: Path, value: unknown) => void;
  /** Ekleme, silme, taşıma gibi geri alınabilir değişiklikler. */
  change: (path: Path, value: unknown, message?: string) => void;
  issue: (path: Path) => string | undefined;
  hasIssueUnder: (path: Path) => boolean;
  notify: (message: string) => void;
  /** Yeni kaydın kimliği kaydedilince değişir; formdaki yeri bu sabit adla izlenir. */
  stableKey: (id: string) => string;
};

export const EditorContext = createContext<EditorApi | null>(null);

export function useEditor(): EditorApi {
  const api = useContext(EditorContext);
  if (!api) throw new Error("useEditor yalnızca düzenleyici içinde kullanılabilir.");
  return api;
}

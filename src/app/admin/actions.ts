"use server";

import { revalidatePath } from "next/cache";
import { validateContent, type Content, type ContentIssue } from "@/content/schema";
import { isAdmin, isConfigured, requireAdmin, signIn, signOut } from "@/lib/auth";
import { deleteMedia, listMedia, type MediaItem } from "@/lib/media";
import { getRevision, getStored, listRevisions, saveContent, type Revision } from "@/lib/store";

export type LoginState = { error: string } | null;

export async function login(_previous: LoginState, form: FormData): Promise<LoginState> {
  if (!isConfigured()) return { error: "Panelin kurulumu tamamlanmamış." };
  const password = form.get("password");
  if (typeof password !== "string" || !password) return { error: "Şifreni yaz." };
  let result: Awaited<ReturnType<typeof signIn>>;
  try {
    result = await signIn(password);
  } catch (error) {
    console.error(error);
    return { error: "Veritabanına ulaşılamadı. Biraz sonra yeniden dene." };
  }
  if (result === "locked") return { error: "Çok fazla deneme yapıldı. 15 dakika sonra yeniden dene." };
  if (result === "wrong") return { error: "Şifre yanlış." };
  revalidatePath("/admin");
  return null;
}

export async function logout(): Promise<void> {
  await signOut();
  revalidatePath("/admin");
}

export type SaveResult =
  | { status: "saved"; version: number; content: Content }
  | { status: "invalid"; issues: ContentIssue[] }
  | { status: "conflict"; currentVersion: number }
  | { status: "signed-out" }
  | { status: "error" };

export async function publish(value: unknown, baseVersion: number): Promise<SaveResult> {
  if (!(await isAdmin())) return { status: "signed-out" };
  const checked = validateContent(value);
  if (!checked.ok) return { status: "invalid", issues: checked.issues };
  if (!Number.isInteger(baseVersion) || baseVersion < 0) return { status: "error" };
  try {
    const result = await saveContent(checked.content, baseVersion);
    if (result === "conflict") return { status: "conflict", currentVersion: (await getStored()).version };
    // Ana sayfa, sitemap ve paylaşım görseli birlikte yenilenir.
    revalidatePath("/", "layout");
    return { status: "saved", version: result.version, content: checked.content };
  } catch (error) {
    console.error(error);
    return { status: "error" };
  }
}

export async function fetchRevisions(): Promise<Revision[]> {
  await requireAdmin();
  return listRevisions();
}

export async function fetchRevision(version: number): Promise<Content | null> {
  await requireAdmin();
  return Number.isInteger(version) ? getRevision(version) : null;
}

export async function fetchMedia(): Promise<MediaItem[]> {
  await requireAdmin();
  return listMedia();
}

export async function removeMedia(id: string, url: string): Promise<"deleted" | "in-use"> {
  await requireAdmin();
  const { content } = await getStored();
  if (JSON.stringify(content).includes(url)) return "in-use";
  await deleteMedia(id);
  return "deleted";
}

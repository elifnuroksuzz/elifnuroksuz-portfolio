import "server-only";
import { databaseUrl, db, ensureSchema } from "./db";
import { slugify } from "@/content/labels";

/** Vercel istek gövdesini 4,5 MB ile sınırlar. */
export const MAX_UPLOAD = 4 * 1024 * 1024;

export type MediaItem = { id: string; name: string; mime: string; size: number; url: string; createdAt: string };

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** Türü dosya adına ya da tarayıcının söylediğine göre değil, içeriğine göre belirler. */
export function detectType(bytes: Uint8Array): string | null {
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  return null;
}

export function mediaUrl(id: string, name: string): string {
  return `/media/${id}/${name}`;
}

export async function saveMedia(originalName: string, mime: string, bytes: Uint8Array): Promise<MediaItem> {
  await ensureSchema();
  const name = `${slugify(originalName.replace(/\.[^.]*$/, "")) || "dosya"}.${EXTENSIONS[mime]}`;
  const [row] = await db()<{ id: string; created_at: Date }[]>`
    insert into site_media (name, mime, size, bytes)
    values (${name}, ${mime}, ${bytes.length}, ${Buffer.from(bytes)})
    returning id, created_at`;
  if (!row) throw new Error("Dosya kaydedilemedi.");
  return { id: row.id, name, mime, size: bytes.length, url: mediaUrl(row.id, name), createdAt: row.created_at.toISOString() };
}

export async function listMedia(): Promise<MediaItem[]> {
  await ensureSchema();
  const rows = await db()<{ id: string; name: string; mime: string; size: number; created_at: Date }[]>`
    select id, name, mime, size, created_at from site_media order by created_at desc`;
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    mime: row.mime,
    size: row.size,
    url: mediaUrl(row.id, row.name),
    createdAt: row.created_at.toISOString(),
  }));
}

export async function readMedia(id: string): Promise<{ name: string; mime: string; bytes: Buffer } | null> {
  if (!databaseUrl() || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return null;
  await ensureSchema();
  const [row] = await db()<{ name: string; mime: string; bytes: Buffer }[]>`
    select name, mime, bytes from site_media where id = ${id}`;
  return row ?? null;
}

export async function deleteMedia(id: string): Promise<void> {
  await ensureSchema();
  await db()`delete from site_media where id = ${id}`;
}

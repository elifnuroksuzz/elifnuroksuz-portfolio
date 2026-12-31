import type { MediaItem } from "./media";

const MAX_SIDE = 1800;

/** Büyük fotoğrafları tarayıcıda küçültür; hem yükleme sınırına takılmaz hem site hızlı açılır. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 600_000) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name, { type: blob.type });
}

export async function uploadFile(file: File): Promise<MediaItem> {
  let ready = file;
  try {
    ready = await shrink(file);
  } catch {
    // Tarayıcı görseli açamadıysa dosya olduğu gibi gider, türünü sunucu denetler.
  }
  if (ready.size > 4 * 1024 * 1024) throw new Error("Dosya 4 MB'tan büyük olamaz.");
  const form = new FormData();
  form.set("file", ready, file.name);
  let response: Response;
  try {
    response = await fetch("/admin/dosya", { method: "POST", body: form });
  } catch {
    throw new Error("Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.");
  }
  const body = (await response.json().catch(() => null)) as MediaItem | { error: string } | null;
  if (!response.ok || !body || "error" in body) {
    throw new Error(body && "error" in body ? body.error : "Dosya yüklenemedi.");
  }
  return body;
}

export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toLocaleString("tr", { maximumFractionDigits: 1 })} MB`;
}

import { readMedia } from "@/lib/media";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  const { id } = await params;
  const file = await readMedia(id);
  if (!file) return new Response("Dosya bulunamadı.", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `inline; filename="${file.name}"`,
      // Her yükleme yeni bir adres alır, bu yüzden süresiz önbelleğe alınabilir.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

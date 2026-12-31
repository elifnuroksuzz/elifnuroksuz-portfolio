import { isAdmin } from "@/lib/auth";
import { detectType, MAX_UPLOAD, saveMedia } from "@/lib/media";

const fail = (message: string, status: number) => Response.json({ error: message }, { status });

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Bu istek kabul edilmedi.", 403);
  if (!(await isAdmin())) return fail("Oturumun kapanmış. Yeniden giriş yap.", 401);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD + 100_000) {
    return fail("Dosya 4 MB'tan büyük olamaz.", 413);
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return fail("Dosya okunamadı.", 400);
  }
  if (!(file instanceof File) || file.size === 0) return fail("Dosya seçilmedi.", 400);
  if (file.size > MAX_UPLOAD) return fail("Dosya 4 MB'tan büyük olamaz.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = detectType(bytes);
  if (!mime) return fail("Yalnızca JPG, PNG, WebP ve PDF yüklenebilir.", 415);

  try {
    return Response.json(await saveMedia(file.name, mime, bytes), { status: 201 });
  } catch (error) {
    console.error(error);
    return fail("Dosya kaydedilemedi. Biraz sonra yeniden dene.", 500);
  }
}

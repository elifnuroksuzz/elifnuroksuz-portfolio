"use client";

import { useEffect, useRef, useState } from "react";
import { fetchMedia, fetchRevision, fetchRevisions, removeMedia } from "@/app/admin/actions";
import { validateContent, type Content } from "@/content/schema";
import type { MediaItem } from "@/lib/media";
import type { Revision } from "@/lib/store";
import { formatSize, uploadFile } from "@/lib/upload";
import { useEditor } from "./context";

const when = (iso: string) =>
  new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function FilesPanel({ draft }: { draft: Content }) {
  const { notify } = useEditor();
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const used = JSON.stringify(draft);

  useEffect(() => {
    fetchMedia().then(setItems).catch(() => setError("Dosyalar yüklenemedi. Sayfayı yenile."));
  }, []);

  const upload = async (files: FileList | null) => {
    setBusy(true);
    setError("");
    try {
      for (const file of files ?? []) {
        const saved = await uploadFile(file);
        setItems((current) => [saved, ...(current ?? [])]);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Dosya yüklenemedi.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async (item: MediaItem) => {
    setError("");
    try {
      if ((await removeMedia(item.id, item.url)) === "in-use") {
        setError(`${item.name} yayındaki sitede kullanılıyor. Önce oradan kaldırıp yayınla.`);
        return;
      }
      setItems((current) => (current ?? []).filter((entry) => entry.id !== item.id));
      notify(`${item.name} silindi.`);
    } catch {
      setError("Dosya silinemedi. Yeniden dene.");
    }
  };

  return (
    <>
      <button type="button" className="btn btn-add" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Yükleniyor" : "Dosya yükle"}
      </button>
      <input ref={input} type="file" hidden multiple aria-label="Dosya yükle" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => void upload(event.target.files)} />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {items?.length === 0 && <p className="empty">Henüz dosya yok. JPG, PNG, WebP ve PDF yükleyebilirsin, en fazla 4 MB.</p>}
      <ul className="files">
        {items?.map((item) => (
          <li key={item.id}>
            {item.mime.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.url} alt="" loading="lazy" />
            ) : (
              <span className="file-type">PDF</span>
            )}
            <span className="file-main">
              <a href={item.url} target="_blank" rel="noopener">
                {item.name}
              </a>
              <span className="item-sub">
                {formatSize(item.size)}, {when(item.createdAt)}
              </span>
            </span>
            {used.includes(item.url) ? (
              <span className="item-sub">Kullanılıyor</span>
            ) : (
              <DeleteButton name={item.name} onDelete={() => void remove(item)} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Dosya silmek geri alınamaz, bu yüzden ikinci bir onay ister. */
function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn btn-small" aria-label={`${name}: sil`} onClick={() => setAsking(true)}>
        Sil
      </button>
    );
  }
  return (
    <span className="confirm">
      <button type="button" className="btn btn-small btn-danger" autoFocus onClick={onDelete}>
        Kalıcı olarak sil
      </button>
      <button type="button" className="btn btn-small" onClick={() => setAsking(false)}>
        Vazgeç
      </button>
    </span>
  );
}

export function HistoryPanel({ draft, version, onLoad }: { draft: Content; version: number; onLoad: (content: Content, message: string) => void }) {
  const [items, setItems] = useState<Revision[] | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchRevisions().then(setItems).catch(() => setError("Geçmiş yüklenemedi. Sayfayı yenile."));
  }, [version]);

  const open = async (item: Revision) => {
    setError("");
    const content = await fetchRevision(item.version).catch(() => null);
    if (content) onLoad(content, `${when(item.createdAt)} tarihli sürüm açıldı. Yayına almak için kaydet.`);
    else setError("Bu sürüm açılamadı.");
  };

  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }));
    link.download = `site-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    try {
      const checked = validateContent(JSON.parse(await file.text()));
      if (checked.ok) onLoad(checked.content, "Yedek açıldı. Yayına almak için kaydet.");
      else setError("Bu dosya bu sitenin yedeği değil ya da bozulmuş.");
    } catch {
      setError("Dosya okunamadı. Panelden indirdiğin .json dosyasını seç.");
    }
    if (input.current) input.current.value = "";
  };

  return (
    <>
      <div className="row">
        <button type="button" className="btn" onClick={download}>
          Yedek indir
        </button>
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          Yedekten yükle
        </button>
        <input ref={input} type="file" hidden aria-label="Yedekten yükle" accept="application/json" onChange={(event) => void restore(event.target.files?.[0])} />
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {items?.length === 0 && <p className="empty">Henüz kayıt yok. Her yayınladığında eski sürüm burada kalır.</p>}
      <ol className="files">
        {items?.map((item) => (
          <li key={item.version}>
            <span className="file-main">
              <span>{when(item.createdAt)}</span>
              {item.version === version && <span className="item-sub">Şu an yayında</span>}
            </span>
            {item.version !== version && (
              <button type="button" className="btn btn-small" onClick={() => void open(item)}>
                Bu sürümü aç
              </button>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

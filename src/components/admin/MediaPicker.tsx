"use client";

import { useEffect, useRef, useState } from "react";
import { fetchMedia } from "@/app/admin/actions";
import type { MediaItem } from "@/lib/media";
import { formatSize } from "@/lib/upload";

export function MediaPicker({ kind, onPick, onClose }: { kind: "image" | "file"; onPick: (url: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    fetchMedia()
      .then((all) => setItems(all.filter((item) => item.mime.startsWith("image/") === (kind === "image"))))
      .catch(() => setFailed(true));
  }, [kind]);

  return (
    <dialog ref={dialog} className="dialog" onClose={onClose} aria-labelledby="dosya-sec">
      <div className="dialog-head">
        <h2 id="dosya-sec">{kind === "image" ? "Görsel seç" : "Dosya seç"}</h2>
        <button type="button" className="btn" onClick={() => dialog.current?.close()}>
          Kapat
        </button>
      </div>
      {failed && <p className="field-error">Dosyalar yüklenemedi. Pencereyi kapatıp yeniden dene.</p>}
      {!failed && !items && <p>Yükleniyor</p>}
      {items?.length === 0 && <p>Henüz yüklediğin {kind === "image" ? "görsel" : "dosya"} yok.</p>}
      {items && items.length > 0 && (
        <ul className="media-grid">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onPick(item.url)}>
                {kind === "image" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt="" loading="lazy" />
                )}
                <span>{item.name}</span>
                <span className="item-sub">{formatSize(item.size)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </dialog>
  );
}

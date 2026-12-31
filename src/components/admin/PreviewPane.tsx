"use client";

import { useEffect, useRef, useState } from "react";
import { prepareContent } from "@/content/edit";
import type { Content } from "@/content/schema";
import type { PreviewMessage } from "./Preview";

const DEVICES = { desktop: { label: "Bilgisayar", width: 1280 }, phone: { label: "Telefon", width: 390 } } as const;
type Device = keyof typeof DEVICES;

export function PreviewPane({ content, scrollTo }: { content: Content; scrollTo?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => send(frame.current, { type: "content", content: prepareContent(content) }), 120);
    return () => clearTimeout(timer);
  }, [content, ready]);

  useEffect(() => {
    if (!ready || !scrollTo) return;
    const timer = setTimeout(() => send(frame.current, { type: "scroll", id: scrollTo }), 260);
    return () => clearTimeout(timer);
  }, [scrollTo, ready]);

  const width = DEVICES[device].width;
  const scale = size.width ? Math.min(1, size.width / width) : 1;

  return (
    <aside className="preview" aria-label="Önizleme">
      <div className="preview-head">
        <p>Önizleme</p>
        <div className="segments" role="group" aria-label="Ekran genişliği">
          {(Object.keys(DEVICES) as Device[]).map((key) => (
            <button key={key} type="button" aria-pressed={device === key} onClick={() => setDevice(key)}>
              {DEVICES[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="stage" ref={stage}>
        <iframe
          ref={frame}
          title="Sitenin yayınlanmamış hali"
          src="/admin/onizleme"
          style={{ width, height: size.height / scale, transform: `translateX(${Math.max(0, (size.width - width * scale) / 2)}px) scale(${scale})` }}
        />
      </div>
    </aside>
  );
}

function send(frame: HTMLIFrameElement | null, message: PreviewMessage) {
  frame?.contentWindow?.postMessage(message, window.location.origin);
}

"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Field } from "@/content/fields";
import type { Path } from "@/content/edit";
import { MONTHS } from "@/lib/dates";
import { displayUrl } from "@/lib/url";
import { uploadFile } from "@/lib/upload";
import { useEditor } from "./context";
import { ListEditor } from "./ListEditor";
import { MediaPicker } from "./MediaPicker";

type ControlProps = { id: string; describedBy?: string; invalid?: boolean };

export function FieldSet({ fields, path }: { fields: Field[]; path: Path }) {
  const { get } = useEditor();
  const item = (get(path) ?? {}) as Record<string, unknown>;
  return (
    <div className="fields">
      {fields.map((field) =>
        field.showIf && !field.showIf(item) ? null : <FieldRow key={field.key} field={field} path={[...path, field.key]} />,
      )}
    </div>
  );
}

function FieldRow({ field, path }: { field: Field; path: Path }) {
  const { get, set, issue } = useEditor();
  const id = useId();
  const value = get(path);
  const error = issue(path);
  const describedBy = [field.help && `${id}-yardim`, error && `${id}-hata`].filter(Boolean).join(" ") || undefined;
  const control: ControlProps = { id, describedBy, invalid: Boolean(error) };

  if (field.type === "list") {
    return (
      <div className="field field-group">
        <p className="field-label">{field.label}</p>
        <ListEditor list={field} path={path} nested />
      </div>
    );
  }
  if (field.type === "lines") {
    return (
      <div className="field field-group">
        <p className="field-label">{field.label}</p>
        <LinesControl value={(value as string[]) ?? []} path={path} itemName={field.itemName} />
      </div>
    );
  }
  if (field.type === "toggle") {
    return (
      <div className="field">
        <label className="toggle">
          <input type="checkbox" checked={Boolean(value)} onChange={(event) => set(path, event.target.checked)} aria-describedby={describedBy} />
          <span>{field.label}</span>
        </label>
        <Notes id={id} help={field.help} error={error} />
      </div>
    );
  }

  let input: ReactNode;
  switch (field.type) {
    case "textarea":
      input = <TextArea {...control} rows={field.rows} placeholder={field.placeholder} value={String(value ?? "")} onChange={(next) => set(path, next)} />;
      break;
    case "date":
      input = <DateControl {...control} label={field.label} value={String(value ?? "")} onChange={(next) => set(path, next)} />;
      break;
    case "color":
      input = <ColorControl {...control} value={String(value ?? "")} onChange={(next) => set(path, next)} />;
      break;
    case "tags":
      input = <TagsControl {...control} value={(value as string[]) ?? []} onChange={(next) => set(path, next)} />;
      break;
    case "image":
    case "file":
      input = <MediaControl {...control} kind={field.type} label={field.label} value={String(value ?? "")} onChange={(next) => set(path, next)} />;
      break;
    default:
      input = (
        <input
          id={id}
          type={field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text"}
          inputMode={field.type === "url" ? "url" : undefined}
          placeholder={field.placeholder}
          value={String(value ?? "")}
          onChange={(event) => set(path, event.target.value)}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
        />
      );
  }

  return (
    <div className={`field${field.half ? " field-half" : ""}`}>
      <label className="field-label" htmlFor={id}>
        {field.label}
      </label>
      {input}
      <Notes id={id} help={field.help} error={error} />
    </div>
  );
}

function Notes({ id, help, error }: { id: string; help?: string; error?: string }) {
  return (
    <>
      {error && (
        <p className="field-error" id={`${id}-hata`}>
          {error}
        </p>
      )}
      {help && (
        <p className="field-help" id={`${id}-yardim`}>
          {help}
        </p>
      )}
    </>
  );
}

function TextArea({ id, describedBy, invalid, rows = 3, placeholder, value, onChange }: ControlProps & { rows?: number; placeholder?: string; value: string; onChange: (value: string) => void }) {
  return (
    <textarea
      id={id}
      rows={rows}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
    />
  );
}

/** Yıl zorunlu, ay isteğe bağlı: "2026" ya da "2026-03". */
function DateControl({ id, describedBy, invalid, label, value, onChange }: ControlProps & { label: string; value: string; onChange: (value: string) => void }) {
  const [year = "", month = ""] = value.split("-");
  const update = (nextYear: string, nextMonth: string) => onChange(nextMonth ? `${nextYear}-${nextMonth}` : nextYear);
  return (
    <div className="date">
      <select aria-label={`${label}, ay`} value={month} onChange={(event) => update(year, event.target.value)}>
        <option value="">Ay yok</option>
        {MONTHS.map((name, index) => (
          <option key={name} value={String(index + 1).padStart(2, "0")}>
            {name}
          </option>
        ))}
      </select>
      <input
        id={id}
        inputMode="numeric"
        maxLength={4}
        placeholder="Yıl"
        value={year}
        onChange={(event) => update(event.target.value.replace(/\D/g, ""), month)}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      />
    </div>
  );
}

function ColorControl({ id, describedBy, invalid, value, onChange }: ControlProps & { value: string; onChange: (value: string) => void }) {
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  const low = valid && contrastWithWhite(value) < 4.5;
  return (
    <>
      <div className="color">
        <input type="color" aria-label="Renk seç" value={valid ? value : "#000000"} onChange={(event) => onChange(event.target.value.toUpperCase())} />
        <input id={id} value={value} maxLength={7} onChange={(event) => onChange(event.target.value)} aria-describedby={describedBy} aria-invalid={invalid || undefined} />
      </div>
      {low && <p className="field-warn">Bu renk beyaz üzerinde zor okunur. Daha koyu bir ton seç.</p>}
    </>
  );
}

function contrastWithWhite(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 1.05 / (0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5) + 0.05);
}

function TagsControl({ id, describedBy, invalid, value, onChange }: ControlProps & { value: string[]; onChange: (value: string[]) => void }) {
  // Yazarken virgül ve boşluklar korunur; içerik dışarıdan değişirse metin yenilenir.
  const [text, setText] = useState(value.join(", "));
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setText(value.join(", "));
  }
  return (
    <textarea
      id={id}
      rows={2}
      value={text}
      onChange={(event) => {
        const next = event.target.value.split(/[,\n]/).map((tag) => tag.trim()).filter(Boolean);
        setText(event.target.value);
        setLast(next);
        onChange(next);
      }}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
    />
  );
}

function LinesControl({ value, path, itemName }: { value: string[]; path: Path; itemName: string }) {
  const { set, change, issue } = useEditor();
  const root = useRef<HTMLDivElement>(null);
  // Odak, çizim beklenmeden geçer; hızlı yazarken harf kaybolmaz.
  const changeAndFocus = (next: string[], index: number, message?: string) => {
    flushSync(() => change(path, next, message));
    root.current?.querySelectorAll("textarea")[Math.max(0, index)]?.focus();
  };

  return (
    <div className="lines" ref={root}>
      {value.map((line, index) => {
        const error = issue([...path, index]);
        return (
          <div className="line" key={index}>
            <textarea
              rows={2}
              aria-label={`${itemName} ${index + 1}`}
              aria-invalid={error ? true : undefined}
              value={line}
              onChange={(event) => set([...path, index], event.target.value.replace(/\n/g, " "))}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                changeAndFocus([...value.slice(0, index + 1), "", ...value.slice(index + 1)], index + 1);
              }}
            />
            <div className="line-actions">
              <IconButton
                label={`${itemName} ${index + 1}: yukarı taşı`}
                icon="up"
                disabled={index === 0}
                onClick={() => {
                  const next = [...value];
                  next.splice(index - 1, 0, ...next.splice(index, 1));
                  change(path, next);
                }}
              />
              <IconButton
                label={`${itemName} ${index + 1}: sil`}
                icon="remove"
                onClick={() => changeAndFocus(value.filter((_, position) => position !== index), index - 1, "Madde silindi.")}
              />
            </div>
            {error && <p className="field-error">{error}</p>}
          </div>
        );
      })}
      <button type="button" className="btn btn-add" onClick={() => changeAndFocus([...value, ""], value.length)}>
        {itemName} ekle
      </button>
    </div>
  );
}

function MediaControl({ id, describedBy, invalid, kind, label, value, onChange }: ControlProps & { kind: "image" | "file"; label: string; value: string; onChange: (value: string) => void }) {
  const { notify } = useEditor();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange((await uploadFile(file)).url);
      notify("Dosya yüklendi. Yayına almak için kaydet.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Dosya yüklenemedi.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="media">
      {value && kind === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="media-thumb" />
      )}
      <div className="media-main">
        {value ? (
          <a href={value} target="_blank" rel="noopener" className="media-name">
            {displayUrl(value.split("/").pop() ?? value)}
          </a>
        ) : (
          <p className="media-name media-none">{kind === "image" ? "Görsel yok" : "Dosya yok"}</p>
        )}
        <div className="media-actions">
          <button type="button" className="btn" id={id} aria-describedby={describedBy} data-invalid={invalid || undefined} disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Yükleniyor" : value ? "Değiştir" : "Yükle"}
          </button>
          <button type="button" className="btn" onClick={() => setPicking(true)}>
            Dosyalardan seç
          </button>
          {value && (
            <button type="button" className="btn" onClick={() => onChange("")}>
              Kaldır
            </button>
          )}
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={`${label} yükle`}
        accept={kind === "image" ? "image/jpeg,image/png,image/webp" : "application/pdf"}
        onChange={(event) => void upload(event.target.files?.[0])}
      />
      {picking && (
        <MediaPicker
          kind={kind}
          onClose={() => setPicking(false)}
          onPick={(url) => {
            onChange(url);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

const ICONS = {
  up: "M8 3.5v9M4 7.5l4-4 4 4",
  down: "M8 12.5v-9M4 8.5l4 4 4-4",
  remove: "M4 4l8 8M12 4l-8 8",
} as const;

export function IconButton({ label, icon, disabled, onClick, focusKey }: { label: string; icon: keyof typeof ICONS; disabled?: boolean; onClick: () => void; focusKey?: string }) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} disabled={disabled} onClick={onClick} data-focus={focusKey}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  );
}

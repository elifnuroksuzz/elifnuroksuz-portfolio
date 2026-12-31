"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { draftId, move, type Path } from "@/content/edit";
import type { ListSpec } from "@/content/fields";
import { useEditor } from "./context";
import { FieldSet, IconButton } from "./fields";

type Item = Record<string, unknown> & { id: string; visible?: boolean };

export function ListEditor({ list, path, nested = false, locked }: { list: ListSpec; path: Path; nested?: boolean; locked?: (item: Item) => string | undefined }) {
  const { get, change, hasIssueUnder, stableKey } = useEditor();
  const items = (get(path) as Item[] | undefined) ?? [];
  const [open, setOpen] = useState<Set<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Taşınan kaydın düğmesi yeniden çizilince odak kaybolmasın.
  const shift = (item: Item, from: number, to: number) => {
    flushSync(() => change(path, move(items, from, to)));
    const find = (name: string) => root.current?.querySelector<HTMLButtonElement>(`[data-focus="${name}-${item.id}"]:not(:disabled)`);
    const [same, other] = to < from ? ["up", "down"] : ["down", "up"];
    (find(same) ?? find(other))?.focus();
  };

  const add = () => {
    const item = { ...list.empty(), id: draftId() };
    const last = nested || path[0] === "skills" || path[0] === "sections";
    flushSync(() => {
      change(path, last ? [...items, item] : [item, ...items]);
      setOpen((current) => new Set(current).add(item.id));
    });
    root.current?.querySelector<HTMLElement>(`[data-item="${item.id}"] :is(input:not([type=checkbox]), textarea)`)?.focus();
  };

  return (
    <div className={`list${nested ? " list-nested" : ""}`} ref={root}>
      {!nested && (
        <button type="button" className="btn btn-add" onClick={add}>
          {list.itemName} ekle
        </button>
      )}
      {items.length === 0 && !nested && <p className="empty">Henüz kayıt yok. Bölüm sitede görünmez, ilk kaydı ekleyince açılır.</p>}
      <ol>
        {items.map((item, index) => {
          const title = String(item[list.titleKey] || "").trim() || `Yeni ${list.itemName.toLocaleLowerCase("tr")}`;
          const subtitle = list.subtitleKey ? String(item[list.subtitleKey] || "") : "";
          const invalid = hasIssueUnder([...path, index]);
          const key = stableKey(item.id);
          const expanded = open.has(key) || invalid;
          const hidden = item.visible === false;
          const lock = locked?.(item);
          return (
            <li key={key} data-item={key} className="item" data-hidden={hidden || undefined} data-invalid={invalid || undefined}>
              <div className="item-head">
                <button type="button" className="item-title" aria-expanded={expanded} onClick={() => toggle(key)}>
                  <span className="item-name">{title}</span>
                  {subtitle && <span className="item-sub">{subtitle}</span>}
                </button>
                <div className="item-actions">
                  {item.visible !== undefined && (
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-pressed={hidden}
                      aria-label={hidden ? `${title}: göster` : `${title}: gizle`}
                      onClick={() => change([...path, index, "visible"], hidden)}
                    >
                      {hidden ? "Göster" : "Gizle"}
                    </button>
                  )}
                  <IconButton
                    label={`${title}: yukarı taşı`}
                    icon="up"
                    disabled={index === 0}
                    focusKey={`up-${item.id}`}
                    onClick={() => shift(item, index, index - 1)}
                  />
                  <IconButton
                    label={`${title}: aşağı taşı`}
                    icon="down"
                    disabled={index === items.length - 1}
                    focusKey={`down-${item.id}`}
                    onClick={() => shift(item, index, index + 1)}
                  />
                  {!lock && (
                    <IconButton
                      label={`${title}: sil`}
                      icon="remove"
                      onClick={() => change(path, items.filter((entry) => entry.id !== item.id), `“${title}” silindi.`)}
                    />
                  )}
                </div>
              </div>
              {expanded && (
                <div className="item-body">
                  {lock && <p className="field-help">{lock}</p>}
                  <FieldSet fields={list.fields} path={[...path, index]} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {nested && (
        <button type="button" className="btn btn-add" onClick={add}>
          {list.itemName} ekle
        </button>
      )}
    </div>
  );
}

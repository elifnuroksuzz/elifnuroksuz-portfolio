import { uniqueId } from "./labels";
import { panels, type Field, type ListSpec } from "./fields";
import type { Content } from "./schema";

export type Path = (string | number)[];

export function getIn(value: unknown, path: Path): unknown {
  return path.reduce<unknown>((current, key) => (current as Record<string | number, unknown> | undefined)?.[key], value);
}

export function setIn<T>(value: T, path: Path, next: unknown): T {
  const [key, ...rest] = path;
  if (key === undefined) return next as T;
  if (Array.isArray(value)) {
    const copy = [...value];
    copy[key as number] = setIn(copy[key as number], rest, next);
    return copy as T;
  }
  const record = value as Record<string, unknown>;
  return { ...record, [key]: setIn(record[key as string], rest, next) } as T;
}

export function move<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item as T);
  return copy;
}

/** Yeni kayda, kaydedilene kadar geçerli bir kimlik verir. */
export const DRAFT_PREFIX = "taslak-";
export function draftId(): string {
  return `${DRAFT_PREFIX}${Math.random().toString(36).slice(2, 10)}`;
}

type Item = Record<string, unknown> & { id: string };

type Renamed = (from: string, to: string) => void;

function cleanFields(item: Record<string, unknown>, fields: Field[], usedIds: Set<string>, renamed: Renamed): Record<string, unknown> {
  const next = { ...item };
  for (const field of fields) {
    if (field.type === "tags" || field.type === "lines") {
      next[field.key] = ((next[field.key] as string[]) ?? []).map((entry) => entry.trim()).filter(Boolean);
    }
    if (field.type === "list") next[field.key] = cleanList(next[field.key] as Item[], field, usedIds, renamed);
  }
  return next;
}

function cleanList(items: Item[], list: ListSpec, usedIds: Set<string>, renamed: Renamed): Item[] {
  return items.map((item) => {
    let id = item.id;
    if (id.startsWith(DRAFT_PREFIX)) {
      id = uniqueId(String(item[list.titleKey] ?? ""), usedIds);
      usedIds.add(id);
      renamed(item.id, id);
    }
    return { ...cleanFields(item, list.fields, usedIds, renamed), id };
  });
}

function collectIds(value: unknown, ids: Set<string>) {
  if (Array.isArray(value)) value.forEach((entry) => collectIds(entry, ids));
  else if (value && typeof value === "object") {
    const { id } = value as { id?: unknown };
    if (typeof id === "string") ids.add(id);
    Object.values(value).forEach((entry) => collectIds(entry, ids));
  }
}

/** Boş satırları atar, yeni kayıtlara başlıklarından okunur bir adres verir. */
export function prepareContent(content: Content, renamed: Renamed = () => {}): Content {
  const used = new Set<string>(["iletisim", "ust", "icerik", "takvim"]);
  collectIds(content, used);
  let next = content as unknown as Record<string, unknown>;
  for (const panel of panels) {
    if (panel.kind === "list") {
      next = { ...next, [panel.key]: cleanList(next[panel.key] as Item[], panel.list, used, renamed) };
    } else {
      for (const part of panel.parts) {
        next = { ...next, [part.key]: cleanFields(next[part.key] as Record<string, unknown>, part.fields, used, renamed) };
      }
    }
  }
  return next as unknown as Content;
}

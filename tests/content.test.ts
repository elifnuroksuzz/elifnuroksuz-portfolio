import { describe, expect, it } from "vitest";
import { defaultContent } from "@/content/default";
import { draftId, move, prepareContent, setIn } from "@/content/edit";
import { panels, type Field } from "@/content/fields";
import { slugify, uniqueId } from "@/content/labels";
import { validateContent } from "@/content/schema";
import { isSafeUrl } from "@/lib/url";

describe("içerik", () => {
  it("ilk içerik geçerlidir ve kaydedilince değişmez", () => {
    const result = validateContent(defaultContent);
    expect(result).toEqual({ ok: true, content: defaultContent });
    expect(prepareContent(defaultContent)).toEqual(defaultContent);
  });

  it("repodaki içerik başkasının telefonunu ya da e-postasını içermez", () => {
    const text = JSON.stringify(defaultContent);
    expect(text.match(/\+90[ \d]+/g)?.map((value) => value.trim())).toEqual([defaultContent.contact.phone]);
    expect(new Set(text.match(/[\w.]+@[\w.]+\.\w+/g))).toEqual(new Set([defaultContent.contact.email]));
  });

  it("zararlı adresleri reddeder", () => {
    for (const url of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "//kotu.example", "/\\kotu.example", "https://", "ftp://a.com"]) {
      expect(isSafeUrl(url), url).toBe(false);
    }
    for (const url of ["", "https://ornek.com/a?b=c", "/media/a.pdf", "mailto:a@b.com", "tel:+90535", "#deneyim"]) {
      expect(isSafeUrl(url), url).toBe(true);
    }
  });

  it("hatalı alanın yolunu bildirir", () => {
    const broken = setIn(defaultContent, ["projects", 0, "name"], "  ");
    const result = validateContent(broken);
    expect(result.ok ? [] : result.issues.map((issue) => issue.path)).toEqual(["projects.0.name"]);
  });

  it("yeni kayda başlığından benzersiz bir adres verir", () => {
    const item = { ...defaultContent.projects[0]!, id: draftId(), name: "Kitavox", bullets: [" bir ", "", "iki"] };
    const next = prepareContent({ ...defaultContent, projects: [item, ...defaultContent.projects] });
    expect(next.projects[0]?.id).toBe("kitavox-2");
    expect(next.projects[0]?.bullets).toEqual(["bir", "iki"]);
  });

  it("Türkçe harfleri adrese çevirir", () => {
    expect(slugify("Işık Çığ Şölen Öğüt İzmir")).toBe("isik-cig-solen-ogut-izmir");
    expect(uniqueId("!!!", ["kayit"])).toBe("kayit-2");
  });

  it("sıralamayı sınırların dışına taşımaz", () => {
    expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});

/** Panelde düzenlenemeyen alan kalmasın: her içerik alanının bir form karşılığı olmalı. */
describe("panel", () => {
  const SYSTEM = new Set(["id", "type"]);

  const missing = (value: Record<string, unknown>, fields: Field[], path: string, listItem: boolean): string[] =>
    Object.entries(value).flatMap(([key, entry]) => {
      if (SYSTEM.has(key) || (listItem && key === "visible")) return [];
      const field = fields.find((candidate) => candidate.key === key);
      if (!field) return [`${path}.${key}`];
      if (field.type !== "list") return [];
      const example = (entry as Record<string, unknown>[])[0] ?? field.empty();
      return missing(example, field.fields, `${path}.${key}`, true);
    });

  it("her alan panelden düzenlenebilir", () => {
    const content = defaultContent as unknown as Record<string, unknown>;
    const covered = new Set<string>();
    const gaps = panels.flatMap((panel) => {
      if (panel.kind === "list") {
        covered.add(panel.key);
        const items = content[panel.key] as Record<string, unknown>[];
        return missing({ ...panel.list.empty(), ...items[0] }, panel.list.fields, panel.key, true);
      }
      return panel.parts.flatMap((part) => {
        covered.add(part.key);
        return missing(content[part.key] as Record<string, unknown>, part.fields, part.key, false);
      });
    });
    expect(gaps).toEqual([]);
    expect([...covered].sort()).toEqual(Object.keys(content).sort());
  });
});

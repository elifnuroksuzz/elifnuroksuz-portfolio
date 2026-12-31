import { describe, expect, it } from "vitest";
import { buildTimeline, type LaneInput, type TimelineItem } from "@/lib/timeline";

const item = (id: string, start: string, end = "", ongoing = false, label = id): TimelineItem => ({ id, label, detail: "", start, end, ongoing });
const lane = (...items: TimelineItem[]): LaneInput[] => [{ kind: "work", label: "İş", items }];
const now = new Date("2026-12-31T09:00:00Z");

describe("takvim", () => {
  it("tarihi olmayan kayıtları atlar, hiç kayıt yoksa çizilmez", () => {
    expect(buildTimeline(lane(item("a", "")), now)).toBeNull();
    expect(buildTimeline([], now)).toBeNull();
  });

  it("devam eden işi bugüne kadar uzatır", () => {
    const chart = buildTimeline(lane(item("eski", "2024-01", "2024-12"), item("is", "2026-03", "", true)), now);
    const current = chart?.lanes[0]?.items.find((entry) => entry.id === "is");
    expect(chart?.years).toEqual([2024, 2025, 2026]);
    expect((current?.left ?? 0) + (current?.width ?? 0)).toBeGreaterThan(99.8);
    expect(current?.done).toBe(100);
  });

  it("gelecekteki bölümü tamamlanmamış sayar", () => {
    const chart = buildTimeline(lane(item("okul", "2026", "2028", true)), now);
    const school = chart?.lanes[0]?.items[0];
    expect(school?.done).toBeGreaterThan(20);
    expect(school?.done).toBeLessThan(30);
  });

  it("bitişi olmayan kaydı tek nokta olarak işaretler", () => {
    const chart = buildTimeline(lane(item("a", "2025-02"), item("b", "2023-01", "2024-01")), now);
    expect(chart?.lanes[0]?.items.find((entry) => entry.id === "a")?.point).toBe(true);
  });

  it("etiketleri üst üste bindirmez", () => {
    const items = Array.from({ length: 8 }, (_, index) => item(`is-${index}`, `2025-0${index + 1}`, `2025-0${index + 1}`, false, "Uzun bir kurum adı"));
    const chart = buildTimeline(lane(item("ilk", "2020", "2021"), ...items), now);
    const placed = chart?.lanes[0]?.items ?? [];
    for (const a of placed) {
      for (const b of placed) {
        if (a === b || a.row !== b.row) continue;
        const span = (entry: typeof a) => {
          const label = entry.label.length * 6.7 + 8;
          const from = entry.left * 8.2 - (entry.placement === "left" ? label : 0);
          const to = (entry.left + entry.width) * 8.2 + (entry.placement === "right" ? label : 0);
          return [from, to] as const;
        };
        const [aFrom, aTo] = span(a);
        const [bFrom, bTo] = span(b);
        expect(aTo <= bFrom || bTo <= aFrom).toBe(true);
      }
    }
  });
});

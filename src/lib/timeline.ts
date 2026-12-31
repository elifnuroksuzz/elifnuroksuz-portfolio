import { parsePartialDate } from "./dates";

/** Çizelge yerleşimi bu genişliğe göre hesaplanır; daha geniş ekranda etiketler çakışmaz. */
const PLOT_WIDTH = 820;
const CHAR_WIDTH = 6.7;
const LABEL_GAP = 8;
const BAR_PADDING = 20;
const MIN_BAR = 10;

export type TimelineItem = {
  id: string;
  label: string;
  detail: string;
  start: string;
  end: string;
  ongoing: boolean;
};

export type LaneKind = "work" | "study" | "publication" | "volunteer";
export type LaneInput = { kind: LaneKind; label: string; items: TimelineItem[] };

export type PlacedItem = {
  id: string;
  label: string;
  detail: string;
  /** Tüm konumlar çizim alanının yüzdesidir. */
  left: number;
  width: number;
  /** Bugüne kadar geçen bölüm, çubuğun yüzdesi olarak. */
  done: number;
  row: number;
  point: boolean;
  ongoing: boolean;
  placement: "inside" | "right" | "left";
};

export type Timeline = {
  years: number[];
  today: number | null;
  lanes: { kind: LaneKind; label: string; rows: number; items: PlacedItem[] }[];
};

type Span = TimelineItem & { from: number; to: number; point: boolean };

function toDecimal(value: string, edge: "start" | "end"): number | null {
  const date = parsePartialDate(value);
  if (!date) return null;
  // Yalnızca yıl biliniyorsa yılın ortası alınır: hata payı iki yönde de eşit kalır.
  if (!date.month) return date.year + 0.5;
  return date.year + (edge === "start" ? date.month - 1 : date.month) / 12;
}

export function decimalYear(date: Date): number {
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  return year + (date.getTime() - start) / (end - start);
}

export function buildTimeline(input: LaneInput[], now: Date): Timeline | null {
  const today = decimalYear(now);
  const spans = input.map((lane) => ({
    ...lane,
    items: lane.items.flatMap((item): Span[] => {
      const point = !item.ongoing && (!item.end || item.end === item.start);
      const start = toDecimal(item.start, "start");
      if (start === null) return [];
      if (point) {
        const date = parsePartialDate(item.start);
        const at = date?.month ? start + 1 / 24 : start;
        return [{ ...item, from: at, to: at, point }];
      }
      const explicitEnd = toDecimal(item.end, "end");
      const end = explicitEnd ?? Math.max(today, start + 1 / 12);
      return [{ ...item, from: start, to: Math.max(end, start + 1 / 24), point }];
    }),
  }));

  const all = spans.flatMap((lane) => lane.items);
  if (all.length === 0) return null;

  const min = Math.floor(Math.min(...all.map((item) => item.from)));
  const max = Math.max(Math.ceil(Math.max(...all.map((item) => item.to))), min + 1);
  const range = max - min;
  const pct = (value: number) => ((value - min) / range) * 100;
  const px = (percent: number) => (percent / 100) * PLOT_WIDTH;

  const lanes = spans
    .filter((lane) => lane.items.length > 0)
    .map((lane) => {
      const rows: number[] = [];
      const items = [...lane.items]
        .sort((a, b) => a.from - b.from || b.to - a.to)
        .map((item): PlacedItem => {
          const left = pct(item.from);
          const width = pct(item.to) - left;
          const labelWidth = item.label.length * CHAR_WIDTH;
          const barStart = px(left) - (item.point ? 6 : 0);
          const barEnd = Math.max(px(left + width), barStart + (item.point ? 12 : MIN_BAR));

          const done = width === 0 ? 100 : ((Math.min(today, item.to) - item.from) / (item.to - item.from)) * 100;
          const solid = (barEnd - barStart) * (Math.max(0, Math.min(100, done)) / 100);

          // Etiket yalnızca çubuğun dolu (geçmiş) bölümüne sığıyorsa içine yazılır.
          let placement: PlacedItem["placement"] = "right";
          if (!item.point && solid >= labelWidth + BAR_PADDING) placement = "inside";
          else if (barEnd + LABEL_GAP + labelWidth > PLOT_WIDTH) placement = "left";

          const from = placement === "left" ? barStart - LABEL_GAP - labelWidth : barStart;
          const to = placement === "right" ? barEnd + LABEL_GAP + labelWidth : barEnd;
          let row = rows.findIndex((occupied) => occupied + 12 <= from);
          if (row === -1) row = rows.length;
          rows[row] = to;

          return {
            id: item.id,
            label: item.label,
            detail: item.detail,
            left,
            width,
            done: Math.max(0, Math.min(100, done)),
            row,
            point: item.point,
            ongoing: item.ongoing,
            placement,
          };
        });
      return { kind: lane.kind, label: lane.label, rows: rows.length, items };
    });

  return {
    years: Array.from({ length: range }, (_, index) => min + index),
    today: today > min && today < max ? pct(today) : null,
    lanes,
  };
}

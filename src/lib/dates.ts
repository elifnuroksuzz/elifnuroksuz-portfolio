/**
 * Tarihler "2026" ya da "2026-03" biçiminde tutulur. Yalnızca yılı bilinen
 * kayıtlara ay uydurmamak için ikisi de geçerlidir.
 */
export const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
] as const;

const PATTERN = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/;

export function isPartialDate(value: string): boolean {
  return value === "" || PATTERN.test(value);
}

export function parsePartialDate(value: string): { year: number; month: number | null } | null {
  const match = PATTERN.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: match[2] ? Number(match[2]) : null };
}

export function formatPartialDate(value: string): string {
  const date = parsePartialDate(value);
  if (!date) return "";
  return date.month ? `${MONTHS[date.month - 1]} ${date.year}` : String(date.year);
}

/** "Mart 2026 – devam ediyor", "Haziran – Eylül 2025", "2020 – 2025", "Şubat 2025" */
export function formatRange(start: string, end: string, ongoing: boolean): string {
  const from = parsePartialDate(start);
  const to = parsePartialDate(end);
  if (!from) return to ? formatPartialDate(end) : "";
  if (ongoing && to) return `${formatPartialDate(start)} – ${formatPartialDate(end)}, devam ediyor`;
  if (ongoing) return `${formatPartialDate(start)} – devam ediyor`;
  if (!to || start === end) return formatPartialDate(start);
  if (from.year === to.year && from.month && to.month) {
    return `${MONTHS[from.month - 1]} – ${MONTHS[to.month - 1]} ${from.year}`;
  }
  return `${formatPartialDate(start)} – ${formatPartialDate(end)}`;
}

/** Sıralama ve karşılaştırma için ondalık yıl. */
export function compareDates(a: string, b: string): number {
  const x = parsePartialDate(a);
  const y = parsePartialDate(b);
  if (!x || !y) return 0;
  return x.year - y.year || (x.month && y.month ? x.month - y.month : 0);
}

import { describe, expect, it } from "vitest";
import { formatPartialDate, formatRange, isPartialDate } from "@/lib/dates";

describe("tarihler", () => {
  it("yıl ve ay-yıl biçimlerini kabul eder", () => {
    for (const value of ["", "2026", "2026-03", "2026-12"]) expect(isPartialDate(value)).toBe(true);
    for (const value of ["26", "2026-13", "2026-3", "-03", "2026-03-01"]) expect(isPartialDate(value)).toBe(false);
  });

  it("Türkçe yazar", () => {
    expect(formatPartialDate("2026-02")).toBe("Şubat 2026");
    expect(formatPartialDate("2026")).toBe("2026");
    expect(formatPartialDate("bozuk")).toBe("");
  });

  it("aralıkları kısaltır", () => {
    expect(formatRange("2026-03", "", true)).toBe("Mart 2026 – devam ediyor");
    expect(formatRange("2025-06", "2025-09", false)).toBe("Haziran – Eylül 2025");
    expect(formatRange("2024-09", "2025-08", false)).toBe("Eylül 2024 – Ağustos 2025");
    expect(formatRange("2026", "2028", true)).toBe("2026 – 2028, devam ediyor");
    expect(formatRange("2025-02", "", false)).toBe("Şubat 2025");
    expect(formatRange("", "", false)).toBe("");
  });
});

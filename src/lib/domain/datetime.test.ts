import { describe, it, expect } from "vitest";
import { todayISO, currentYearMonth } from "./datetime";

describe("todayISO / currentYearMonth (America/Sao_Paulo)", () => {
  it("usa o fuso de negócio, não UTC, na virada de dia", () => {
    // 2025-07-01T00:30:00Z = 2025-06-30 21:30 em São Paulo (UTC-3)
    const instant = new Date("2025-07-01T00:30:00Z");
    expect(todayISO(instant)).toBe("2025-06-30");
    expect(currentYearMonth(instant)).toEqual({ ano: 2025, mes: 6 });
  });

  it("retorna o dia correto no meio do dia", () => {
    const instant = new Date("2025-03-15T15:00:00Z"); // 12:00 BRT
    expect(todayISO(instant)).toBe("2025-03-15");
    expect(currentYearMonth(instant)).toEqual({ ano: 2025, mes: 3 });
  });
});

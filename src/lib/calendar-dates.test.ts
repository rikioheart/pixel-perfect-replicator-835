import { describe, expect, it } from "vitest";
import { calendarDay, isCalendarTaskActive, moveCalendarMonth } from "./calendar-dates";

describe("association calendar dates", () => {
  it("places a late UTC meeting on its Paris civil day", () => {
    expect(calendarDay("2026-12-01T23:30:00Z")).toBe("2026-12-02");
    expect(calendarDay("2026-07-01T22:30:00Z")).toBe("2026-07-02");
  });
  it("keeps a date-only deadline unchanged", () => {
    expect(calendarDay("2026-12-01")).toBe("2026-12-01");
    expect(calendarDay(null)).toBeNull();
    expect(calendarDay("invalid")).toBeNull();
  });
  it("does not skip February when navigating from January 31", () => {
    const next = moveCalendarMonth(new Date(2026, 0, 31), 1);
    expect([next.getFullYear(), next.getMonth(), next.getDate()]).toEqual([2026, 1, 1]);
  });
  it("excludes terminal tasks and retains pending validation deadlines", () => {
    for (const status of ["COMPLETED", "CANCELLED", "ARCHIVED", "VALIDATED", "DONE"]) {
      expect(isCalendarTaskActive(status)).toBe(false);
    }
    expect(isCalendarTaskActive("PENDING_VALIDATION")).toBe(true);
    expect(isCalendarTaskActive("BLOCKED")).toBe(true);
  });
});
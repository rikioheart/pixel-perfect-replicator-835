/** Date-only deadlines keep their civil date; timed meetings use the association's time zone. */
export function calendarDay(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

export function moveCalendarMonth(cursor: Date, direction: number): Date {
  return new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1);
}

export function isCalendarTaskActive(status: string): boolean {
  return !["DONE", "COMPLETED", "VALIDATED", "CANCELLED", "ARCHIVED", "REJECTED"].includes(status);
}
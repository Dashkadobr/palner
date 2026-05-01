function toLocalNoon(date: Date): Date {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = toLocalNoon(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function getStartOfWeek(date: Date): Date {
  const d = toLocalNoon(date);
  const day = d.getDay(); // 0..6 (Sun..Sat)
  const diffToMonday = (day + 6) % 7; // Mon=0, Sun=6
  return addDays(d, -diffToMonday);
}

export function getWeekDays(date: Date): Date[] {
  const start = getStartOfWeek(date);
  return Array.from({ length: 7 }, (_, idx) => addDays(start, idx));
}

export function getISOWeek(date: Date): number {
  // Use local noon to avoid DST edge cases.
  const d = toLocalNoon(date);

  // ISO week date weeks start on Monday, so correct the day number.
  const day = d.getDay() || 7; // 1..7 (Mon..Sun), where Sunday=7
  d.setDate(d.getDate() + 4 - day); // move to nearest Thursday

  const yearStart = new Date(d.getFullYear(), 0, 1);
  const yearStartNoon = toLocalNoon(yearStart);
  const diffDays = Math.floor(
    (d.getTime() - yearStartNoon.getTime()) / 86_400_000,
  );
  return Math.floor(diffDays / 7) + 1;
}

export function formatMonthYear(date: Date): string {
  const formatted = new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(date);

  return formatted.replace(/\s?г\.$/u, "").trim();
}

export function formatISODate(date: Date): string {
  const d = toLocalNoon(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getStartOfMonth(date: Date): Date {
  const d = toLocalNoon(date);
  d.setDate(1);
  return d;
}

export function addMonths(date: Date, months: number): Date {
  const d = toLocalNoon(date);
  const year = d.getFullYear();
  const month = d.getMonth();
  const day = d.getDate();
  const firstOfTarget = new Date(year, month + months, 1);
  const daysInTargetMonth = new Date(
    firstOfTarget.getFullYear(),
    firstOfTarget.getMonth() + 1,
    0,
  ).getDate();
  const nextDay = Math.min(day, daysInTargetMonth);
  return toLocalNoon(new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), nextDay));
}

export function isSameISODate(a: Date, b: Date): boolean {
  return formatISODate(a) === formatISODate(b);
}

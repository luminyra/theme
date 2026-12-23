// A day is a date without a time, as YYYY-MM-DD: what forms and filters keep.

// fromDay is a day's midnight here, for a calendar.
export function fromDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// toDay is the day a moment falls on here.
export function toDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// writeDay writes a day in a language, such as "Dec 1, 2026", or without its
// year.
export function writeDay(day: string, lng?: string, year = true): string {
  return fromDay(day).toLocaleDateString(lng, { ...(year ? { year: "numeric" } : {}), month: "short", day: "numeric" });
}

// writeDays writes a range of days, or one; days that are all of this year go
// without it.
export function writeDays(from: string, to: string, lng?: string, today = toDay(new Date())): string {
  const year = [from, to].some((day) => day.slice(0, 4) !== today.slice(0, 4));
  return from === to ? writeDay(from, lng, year) : `${writeDay(from, lng, year)} – ${writeDay(to, lng, year)}`;
}

// readTime reads a time of day as it is typed, such as 9:30 or 0930, and
// writes it as HH:MM; undefined when it is none.
export function readTime(text: string): string | undefined {
  const [, h, m] = /^(\d{1,2})[:：.]?(\d{2})$/.exec(text.trim()) ?? [];
  return h && Number(h) < 24 && Number(m) < 60 ? `${h.padStart(2, "0")}:${m}` : undefined;
}

// Dates follow the console's language, which may not be the browser's. In
// the browser's own language its region is kept, as in en-GB.
//
// This file is JavaScript, with its types in format.d.ts, so that a
// console's own format.ts can build on it and still be tested by node:test,
// which strips no types under node_modules.

/** @type {string | undefined} */
let locale;

export function formatIn(lng, browser = globalThis.navigator?.language ?? "") {
  locale = browser.split("-")[0] === lng.split("-")[0] ? browser : lng;
}

export const localeOf = () => locale;

export function time(v) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString(locale);
}

export function relative(v, now = Date.now()) {
  if (!v) return "—";
  const s = Math.round((new Date(v).getTime() - now) / 1000);
  const abs = Math.abs(s);
  const fmt = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (abs < 60) return fmt.format(s, "second");
  if (abs < 3600) return fmt.format(Math.round(s / 60), "minute");
  if (abs < 86400) return fmt.format(Math.round(s / 3600), "hour");
  return fmt.format(Math.round(s / 86400), "day");
}

export function when(v, now = new Date()) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return d.toLocaleString(locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

// shortDay writes a UTC day, 2026-12-03, as "Dec 3", or with its weekday.
export function shortDay(day, full = false) {
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  return d.toLocaleDateString(locale, { ...(full && { weekday: "short" }), month: "short", day: "numeric", timeZone: "UTC" });
}

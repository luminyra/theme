// formatIn sets the language dates are written in.
export function formatIn(lng: string, browser?: string): void;

// localeOf is the locale dates and numbers are written in, for a console's
// own formats; undefined is the browser's.
export function localeOf(): string | undefined;

// time writes a moment in full.
export function time(v: string | null | undefined): string;

// relative writes how long ago a moment was, or how far off it is.
export function relative(v: string | null | undefined, now?: number): string;

// when writes a moment briefly: the time today, else the date and time,
// with the year only when it differs.
export function when(v: string | null | undefined, now?: Date): string;

// shortDay writes a UTC day, 2026-12-03, as "Dec 3", or with its weekday.
export function shortDay(day: string, full?: boolean): string;

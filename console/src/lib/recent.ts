// A Place is an address the command palette opens. One with a title is kept
// as opened recently.
export interface Place {
  title?: string;
  sub?: string;
  path: string;
  search?: Record<string, string>;
}

const most = 5;

// The places opened last are kept in the browser as <name>.recent, newest
// first, and offered before anything is typed.
export function readRecent(name: string): Place[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(`${name}.recent`) ?? "[]");
    return Array.isArray(v) ? (v as Place[]).filter((p) => typeof p?.path === "string").slice(0, most) : [];
  } catch {
    return [];
  }
}

const same = (a: Place, b: Place) => a.path === b.path && JSON.stringify(a.search ?? {}) === JSON.stringify(b.search ?? {});

export function remember(name: string, place: Place) {
  localStorage.setItem(`${name}.recent`, JSON.stringify([place, ...readRecent(name).filter((p) => !same(p, place))].slice(0, most)));
}

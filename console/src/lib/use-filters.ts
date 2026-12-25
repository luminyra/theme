import { useNavigate } from "@tanstack/react-router";

import { useHost } from "./host";

type Search = Record<string, string | undefined>;

// useFilters reads and writes the filters in the page's address. Setting
// one replaces the address rather than adding to the history, so that Back
// leaves the page. key names the filters picked, for a table to start over
// with when they change. In a unified console the app, app, is picked in the
// host: it is no filter of the page's, and clearing them leaves it.
export function useFilters<S extends Search>(search: S) {
  const navigate = useNavigate();
  const { app, ...rest } = search;
  const hosted = !!useHost();
  const go = (next: Search) => void navigate({ to: ".", search: next as never, replace: true });
  return {
    set: (name: keyof S & string) => (value: string | undefined) => go({ ...search, [name]: value }),
    // put sets several at once, such as both ends of a range.
    put: (change: Partial<S>) => go({ ...search, ...change }),
    clear: () => go(hosted && app ? { app } : {}),
    active: Object.values(hosted ? rest : search).some(Boolean),
    key: JSON.stringify(search),
  };
}

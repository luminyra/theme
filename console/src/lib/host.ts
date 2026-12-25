import type { RouterHistory } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { createContext, useContext, useEffect, useRef } from "react";

// What the page of a unified console offers the console embedded in it. The
// parts of this package look here: with a host, the Shell draws no frame, and
// what stood in it goes into the host's.

// HostRow is a row the host adds to the command menu.
export interface HostRow {
  value: string;
  title: string;
  sub?: string;
  keywords?: string[];
  icon?: LucideIcon;
  // logo stands in place of the icon.
  logo?: string;
  runs: () => unknown;
}

export interface HostRows {
  heading: string;
  rows: HostRow[];
}

export interface Host {
  // history is the host's own; base is the embedded console's part of it,
  // such as /till.
  history: RouterHistory;
  base: string;
  // app is the app picked in the host, empty for every app.
  app: string;
  pickApp: (app: string) => void;
  // panel is where the embedded console's pages are listed, when there is one.
  panel: HTMLElement | null;
  // rows are the host's own in the command menu, for what is typed.
  rows: (typed: string) => HostRows[];
  signOut: () => void;
}

export const HostContext = createContext<Host | null>(null);

// useHost is the page this console is embedded in, or null where it stands
// alone.
export const useHost = () => useContext(HostContext);

// The top bar's search button and ⌘K open one command menu. An embedded
// console takes it over with its own while it is open.
export interface Finder {
  open: boolean;
  // asked says that it was opened before, so that the menu is loaded.
  asked: boolean;
  show: (open: boolean) => void;
  take: () => () => void;
}

export const FinderContext = createContext<Finder | null>(null);

// historyUnder is the part of a history under base, for a router of its own.
// The router hears only of addresses in that part: outside of it, it would
// take the host's / for its own.
export function historyUnder(shared: RouterHistory, base: string): RouterHistory {
  const within = ({ pathname }: { pathname: string }) => pathname === base || pathname.startsWith(`${base}/`);
  // Until it has been there, it is at no page of its own, so that a link to
  // any of them leads somewhere.
  const nowhere = `${base}/~`;
  let last: RouterHistory["location"] = { ...shared.location, href: nowhere, pathname: nowhere, search: "", hash: "" };
  return {
    ...shared,
    get location() {
      if (within(shared.location)) last = shared.location;
      return last;
    },
    get length() {
      return shared.length;
    },
    subscribe: (hear) => shared.subscribe((event) => within(event.location) && hear(event)),
  };
}

// nextApp says what to do when the app of the open page and the one picked in
// the host differ: the page follows the host, unless the page has just come to
// be of that app, by a link or by Back. A page of no one app in particular
// has "" and follows the host too. A console whose pages are always of one app
// says always: when the host is at every app, it picks the page's.
export function nextApp(page: string, picked: string, before: { page?: string }, always = false): "same" | "pick" | "go" {
  if (page === picked) return "same";
  if (always && picked === "") return "pick";
  return page !== "" && page !== before.page ? "pick" : "go";
}

// useHostApp ties the app that the open page is of to the one picked in the
// host, both ways. page is that app, "" where the page may be of one and says
// none, and null where it has nothing to do with apps; go takes the page to
// another. It returns whether the two agree: until then, show nothing of the
// page. Without a host it does nothing.
export function useHostApp(page: string | null, go: (app: string) => void, always = false): boolean {
  const host = useHost();
  const before = useRef<{ page?: string }>({});
  const picked = host?.app ?? "";
  const step = !host || page === null ? "same" : nextApp(page, picked, before.current, always);
  useEffect(() => {
    if (step === "pick") host!.pickApp(page!);
    if (step === "go") go(picked);
    before.current = { page: page ?? undefined };
    // go is new at each render, and says the same.
  }, [step, page, picked]);
  return step === "same";
}

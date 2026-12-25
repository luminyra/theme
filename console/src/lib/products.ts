// The consoles there are, and the theme color each has until the user picks
// one: no two have the same, so that one sees which console it is.

import type { Accent } from "./accent.ts";

type OwnAccent = Exclude<Accent, "own" | "custom">;

export const products: Record<string, { accent: OwnAccent }> = {
  ward: { accent: "blue" },
  weir: { accent: "teal" },
  quay: { accent: "violet" },
  mast: { accent: "orange" },
  coffer: { accent: "graphite" },
  bell: { accent: "pink" },
  till: { accent: "emerald" },
  crate: { accent: "butter" },
  murmur: { accent: "plum" },
  lark: { accent: "sky" },
  // The console of all of them.
  bridge: { accent: "indigo" },
};

// ownAccent is the theme color of a console's own; blue for one not listed.
export function ownAccent(name: string): OwnAccent {
  return Object.hasOwn(products, name) ? products[name].accent : "blue";
}

// The consoles there are: how each is told apart from the others where they are
// listed together, and the theme color it has until the user picks one.

import type { Accent } from "./accent.ts";

export const productNames = ["ward", "weir", "quay", "mast", "coffer", "bell", "till"] as const;
export type ProductName = (typeof productNames)[number];

const art = "https://images.luminyra.dev/luminyra/github";

export const products: Record<ProductName, { logo: string; accent: Exclude<Accent, "own" | "custom"> }> = {
  ward: { logo: `${art}/ward/logo-v5.webp`, accent: "blue" },
  weir: { logo: `${art}/weir/logo-v5.webp`, accent: "teal" },
  quay: { logo: `${art}/quay/logo-v5.webp`, accent: "violet" },
  mast: { logo: `${art}/mast/logo-v5.webp`, accent: "orange" },
  coffer: { logo: `${art}/coffer/logo-v5.webp`, accent: "graphite" },
  bell: { logo: `${art}/bell/logo-v5.webp`, accent: "pink" },
  till: { logo: `${art}/till/logo-v5.webp`, accent: "emerald" },
};

export function knownProduct(name: string): name is ProductName {
  return (productNames as readonly string[]).includes(name);
}

// ownAccent is the theme color of a console's own; blue for one not listed.
export function ownAccent(name: string): Exclude<Accent, "own" | "custom"> {
  return knownProduct(name) ? products[name].accent : "blue";
}

export interface Sibling {
  name: ProductName;
  href: string;
}

let siblings: Sibling[] = [];
const listeners = new Set<() => void>();

// readConsoles is what config.json says of where the consoles of the
// deployment are, by their names: those that are known and at a web address,
// in the order they are always listed in.
export function readConsoles(consoles: unknown, base: string): Sibling[] {
  if (typeof consoles !== "object" || consoles === null) return [];
  const at = consoles as Record<string, unknown>;
  return productNames.flatMap((name) => {
    const address = Object.hasOwn(at, name) ? at[name] : undefined;
    if (typeof address !== "string" || !address || !URL.canParse(address, base)) return [];
    const url = new URL(address, base);
    return url.protocol === "https:" || url.protocol === "http:" ? [{ name, href: url.href }] : [];
  });
}

// nameConsoles takes the consoles of config.json. The console calls it each
// time it has read the file, as it does shareLook.
export function nameConsoles(consoles?: unknown) {
  const next = readConsoles(consoles, window.location.href);
  if (JSON.stringify(next) === JSON.stringify(siblings)) return;
  siblings = next;
  for (const changed of listeners) changed();
}

export const namedConsoles = () => siblings;

export function onConsoles(changed: () => void): () => void {
  listeners.add(changed);
  return () => void listeners.delete(changed);
}

// The console's theme colors: the console's own (lib/products), presets of
// styles.css, and a custom color.
export const accents = ["own", "blue", "butter", "violet", "teal", "emerald", "orange", "pink", "graphite", "sky", "indigo", "plum", "custom"] as const;
export type Accent = (typeof accents)[number];

export const defaultAccent: Accent = "own";

// knownAccent says that a name is a theme color.
export function knownAccent(name: string | null | undefined): name is Accent {
  return (accents as readonly string[]).includes(name ?? "");
}

// The custom color until one is picked.
export const defaultCustom = "#6366f1";

// readCustom is the color when it is one, as a color picker writes it.
export function readCustom(color: string | null | undefined): string | undefined {
  return color && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined;
}

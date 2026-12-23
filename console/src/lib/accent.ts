// The console's theme colors: blue, as ward's mark, presets of styles.css, and a
// custom color.
export const accents = ["blue", "butter", "violet", "teal", "emerald", "orange", "pink", "graphite", "custom"] as const;
export type Accent = (typeof accents)[number];

export const defaultAccent: Accent = "blue";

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

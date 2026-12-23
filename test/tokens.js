import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile } from "@tailwindcss/node";

export const root = new URL("..", import.meta.url).pathname;
export const tokensCss = readFileSync(new URL("../tokens.css", import.meta.url), "utf8");
export const consoleCss = readFileSync(new URL("../console.css", import.meta.url), "utf8");
export const themeCss = readFileSync(new URL("../theme.css", import.meta.url), "utf8");

/* Compiles Tailwind with the theme and returns the CSS for the given classes. */
export async function build(candidates, entries = ["theme.css"]) {
  const imports = entries.map((entry) => `@import "./${entry}";\n`).join("");
  const compiler = await compile(`@import "tailwindcss";\n${imports}`, {
    base: root,
    onDependency() {},
  });
  return compiler.build(candidates);
}

/* Every `--lm-name: value;` declaration. Each token is declared once. */
export function readTokens(css = tokensCss) {
  const map = new Map();
  for (const [, name, value] of css.matchAll(/(--lm-[\w-]+):\s*([^;]+);/g)) {
    map.set(name, value.trim());
  }
  return map;
}

/* The literal color a token has in one scheme, as `oklch(l c h)`. */
export function resolve(map, name, scheme) {
  const value = map.get(name);
  assert.ok(value, `${name} is defined`);
  const pair = value.match(/^light-dark\((.+),\s*([^,]+)\)$/);
  const picked = pair ? pair[scheme === "light" ? 1 : 2].trim() : value;
  const ref = picked.match(/^var\((--lm-[\w-]+)\)$/);
  if (ref) return resolve(map, ref[1], scheme);
  assert.match(picked, /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/, `${name} is an opaque OKLCH color`);
  return picked;
}

/* An opaque `oklch(l c h)` as linear sRGB channels, below 0 or above 1 for a color that no sRGB screen has. */
export function linear(color) {
  const [L, C, H] = color.match(/[\d.]+/g).map(Number);
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/* The same as sRGB channels from 0 to 1, clipped to the gamut as browsers do. */
export function srgb(color) {
  return linear(color).map((c) => {
    const v = Math.min(1, Math.max(0, c));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  });
}

/* WCAG contrast ratio of two opaque colors. */
export function contrast(a, b) {
  const luminance = (color) => {
    const [r, g, bl] = srgb(color).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

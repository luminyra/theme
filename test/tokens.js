import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile } from "@tailwindcss/node";

export const root = new URL("..", import.meta.url).pathname;
export const tokensCss = readFileSync(new URL("../tokens.css", import.meta.url), "utf8");
export const themeCss = readFileSync(new URL("../theme.css", import.meta.url), "utf8");

/* Compiles Tailwind with the theme and returns the CSS for the given classes. */
export async function build(candidates) {
  const compiler = await compile(`@import "tailwindcss";\n@import "./theme.css";\n`, {
    base: root,
    onDependency() {},
  });
  return compiler.build(candidates);
}

/* Every `--lm-name: value;` declaration. Each color is declared once. */
export function readTokens() {
  const map = new Map();
  for (const [, name, value] of tokensCss.matchAll(/(--lm-[\w-]+):\s*([^;]+);/g)) {
    map.set(name, value.trim());
  }
  return map;
}

/* The opaque hex color a token has in the light or dark scheme. */
export function resolve(map, name, scheme) {
  const value = map.get(name);
  assert.ok(value, `${name} is defined`);
  return pick(map, value, scheme);
}

function pick(map, value, scheme) {
  const pair = value.match(/^light-dark\((.+),\s*([^,]+)\)$/);
  if (pair) return pick(map, pair[scheme === "light" ? 1 : 2].trim(), scheme);
  const ref = value.match(/^var\((--lm-[\w-]+)\)$/);
  if (ref) return resolve(map, ref[1], scheme);
  assert.match(value, /^#[0-9a-f]{6}$/i, `${value} is an opaque hex color`);
  return value.toLowerCase();
}

export function rgb(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

export function contrast(a, b) {
  const luminance = (hex) => {
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const [r, g, bl] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

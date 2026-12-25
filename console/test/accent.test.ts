import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { accents, defaultAccent, knownAccent, readCustom } from "../src/lib/accent.ts";

test("a picked color is kept", () => {
  assert.equal(defaultAccent, "own");
  assert.deepEqual([null, "violet", "nonsense", "toString"].map(knownAccent), [false, true, false, false]);
  assert.deepEqual(["#12ab9F", "#12ab9", "12ab9f", "#12ab9f;", "red", "", null].map(readCustom), ["#12ab9F", ...Array(6).fill(undefined)]);
});

// "own" stands for one of the others, and blue is what the theme has by itself.
const presets = accents.filter((a) => a !== "own" && a !== "blue");

test("every color is a preset of styles.css with a swatch", () => {
  const css = readFileSync(new URL("../console.css", import.meta.url), "utf8");
  assert.ok(css.includes('[data-swatch="blue"]'));
  for (const a of presets) {
    assert.ok(css.includes(`[data-swatch="${a}"]`), a);
    assert.ok(css.includes(`:root[data-accent="${a}"]`), a);
  }
});

// luminance is WCAG's, of a #rrggbb color.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("in every color a button's text and a selected row's read, in both schemes", () => {
  const css = readFileSync(new URL("../console.css", import.meta.url), "utf8");
  for (const a of presets.filter((a) => a !== "custom")) {
    const block = css.slice(css.indexOf(`:root[data-accent="${a}"]`)).split("}")[0];
    const colors = Object.fromEntries([...block.matchAll(/--accent-(\w+): (?:light-dark\((#\w+), (#\w+)\)|(#\w+))/g)].map(([, name, light, dark, both]) => [name, [light ?? both, dark ?? both]]));
    for (const scheme of [0, 1]) {
      for (const [text, under] of [["on", "fill"], ["on", "hover"], ["ink", "wash"]]) {
        const [hi, lo] = [luminance(colors[text][scheme]), luminance(colors[under][scheme])].sort((x, y) => y - x);
        const ratio = (hi + 0.05) / (lo + 0.05);
        assert.ok(ratio >= 4.5, `${a} ${["light", "dark"][scheme]}: ${text} on ${under} is ${ratio.toFixed(2)}`);
      }
    }
  }
});

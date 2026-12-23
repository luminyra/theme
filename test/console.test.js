import assert from "node:assert/strict";
import { test } from "node:test";
import { build, consoleCss, contrast, linear, readTokens, resolve, tokensCss } from "./tokens.js";

const entries = ["theme.css", "console.css"];
const map = readTokens(consoleCss);
const schemes = ["light", "dark"];
const tints = Array.from({ length: 8 }, (_, i) => `--lm-tint-${i + 1}`);
const states = ["--lm-ok", "--lm-warn", "--lm-bad", "--lm-sheet-muted", "--lm-brand-ink"];

/* `oklch(l c h)` as numbers. */
const parts = (color) => color.match(/[\d.]+/g).map(Number);

/* An opaque `oklch(l c h)` as [L, a, b]. */
function lab(color) {
  const [L, C, H] = parts(color);
  return [L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180)];
}

/* `amount` of one color over another, mixed in OKLab as a pill's wash is. */
function wash(top, under, amount) {
  const [a, b] = [lab(top), lab(under)];
  const [L, x, y] = a.map((v, i) => v * amount + b[i] * (1 - amount));
  return `oklch(${L} ${Math.hypot(x, y)} ${((Math.atan2(y, x) * 180) / Math.PI + 360) % 360})`;
}

function atLeast(least, fg, bg, scheme) {
  const ratio = contrast(resolve(map, fg, scheme), resolve(map, bg, scheme));
  assert.ok(ratio >= least, `${scheme}: ${fg} on ${bg} is ${ratio.toFixed(2)}, less than ${least}`);
}

test("colors are OKLCH, and no token of the theme is declared again", () => {
  assert.doesNotMatch(consoleCss, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  const theme = readTokens(tokensCss);
  for (const name of map.keys()) assert.ok(!theme.has(name), `${name} is the consoles' own`);
});

test("only tokens that exist are read", () => {
  const defined = new Set(`${tokensCss}${consoleCss}`.match(/--lm-[\w-]+(?=:)/g));
  for (const [, name] of consoleCss.matchAll(/var\((--lm-[\w-]+)\)/g)) assert.ok(defined.has(name), `${name} is defined`);
});

test("cards and bars are white on a page a cool shade off white", () => {
  for (const name of ["--lm-sheet-raised", "--lm-sheet-float", "--lm-bar"]) assert.equal(resolve(map, name, "light"), "oklch(1 0 0)", name);
  const [page] = parts(resolve(map, "--lm-sheet", "light"));
  assert.ok(page < 0.99 && page > 0.97, `the page is ${page}`);
  const [dark, raised, float] = ["--lm-sheet", "--lm-sheet-raised", "--lm-sheet-float"].map((name) => parts(resolve(map, name, "dark"))[0]);
  assert.ok(raised - dark > 0.03 && float - raised > 0.02, `in the dark, what is higher is lighter: ${dark}, ${raised}, ${float}`);
});

test("every neutral is cool or has no hue: none is cream or brown", () => {
  for (const name of map.keys()) {
    if (!/^--lm-(sheet|bar|on-bar|on-tint)/.test(name) || name === "--lm-bar-ring") continue;
    for (const scheme of schemes) {
      const [, chroma, hue] = parts(resolve(map, name, scheme));
      assert.ok(chroma <= 0.02 && (chroma === 0 || (hue >= 220 && hue <= 280)), `${scheme}: ${name} has chroma ${chroma} at hue ${hue}`);
    }
  }
});

test("text on pages, cards, bars, pills and tints meets WCAG AA", () => {
  const papers = ["--lm-sheet", "--lm-sheet-raised", "--lm-sheet-sunk", "--lm-sheet-float"];
  const pairs = [["--lm-on-brand", "--lm-brand"], ["--lm-on-brand", "--lm-brand-hover"], ["--lm-brand-ink", "--lm-brand-wash"], ["--lm-brand-ink", "--lm-bar"], ["--lm-on-bar", "--lm-bar"], ["--lm-on-bar-muted", "--lm-bar"]];
  for (const paper of papers) pairs.push(["--lm-sheet-ink", paper], ["--lm-sheet-muted", paper]);
  for (const tint of tints) pairs.push(["--lm-on-tint", tint]);
  for (const scheme of schemes) {
    for (const [fg, bg] of pairs) atLeast(4.5, fg, bg, scheme);
    for (const state of states) {
      for (const paper of ["--lm-sheet", "--lm-sheet-raised"]) {
        const [ink, under] = [resolve(map, state, scheme), resolve(map, paper, scheme)];
        const ratio = contrast(ink, wash(ink, under, 0.11));
        assert.ok(ratio >= 4.5, `${scheme}: a ${state} pill on ${paper} is ${ratio.toFixed(2)}`);
      }
    }
  }
});

test("the edge of a checkbox and the ring of what has the focus are seen, at 3 to 1", () => {
  for (const scheme of schemes) {
    for (const paper of ["--lm-sheet", "--lm-sheet-raised"]) {
      atLeast(3, "--lm-sheet-line-strong", paper, scheme);
      atLeast(3, "--lm-brand-ring", paper, scheme);
    }
    atLeast(3, "--lm-bar-ring", "--lm-bar", scheme);
  }
});

test("any two tints are told apart, and are colors a screen has", () => {
  for (const scheme of schemes) {
    for (const tint of tints) assert.ok(linear(resolve(map, tint, scheme)).every((c) => c >= 0 && c <= 1), `${scheme}: ${tint} is in sRGB`);
    const colors = tints.map((tint) => lab(resolve(map, tint, scheme)));
    colors.forEach((a, i) =>
      colors.slice(i + 1).forEach((b, j) => {
        const apart = Math.hypot(...a.map((v, k) => v - b[k]));
        assert.ok(apart > 0.05, `${scheme}: tints ${i + 1} and ${i + j + 2} are ${apart.toFixed(3)} apart`);
      }),
    );
  }
});

test("the utilities compile", async () => {
  const names = ["picture", "pill", "pill-ok", "pill-warn", "pill-bad", "pill-off", "pill-info", ...tints.map((t) => t.slice(5)), "bg-bar", "text-on-bar", "text-on-bar-muted", "bg-sheet", "bg-brand-wash", "text-brand-ink", "text-title", "text-section"];
  const css = await build(names, entries);
  for (const name of names) assert.match(css, new RegExp(String.raw`\.${name} \{`), name);
  assert.match(css, /\.bg-bar \{\s*background-color: var\(--lm-bar\);/);
  assert.doesNotMatch(css, /@variant/);
  assert.match(css, /brightness\(0\.86\)/);
});

test("the theme alone has none of it", async () => {
  assert.doesNotMatch(await build(["pill", "bg-bar", "tint-1", "picture"]), /\.(pill|bg-bar|tint-1|picture)\b/);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { build, contrast, readTokens, resolve, ticketCss, tokensCss } from "./tokens.js";

const entries = ["theme.css", "ticket.css"];
const tints = Array.from({ length: 8 }, (_, i) => `--lm-tint-${i + 1}`);
const states = ["--lm-ok", "--lm-warn", "--lm-bad", "--lm-sheet-muted", "--lm-brand-ink"];

/* An opaque `oklch(l c h)` as [L, a, b]. */
function lab(color) {
  const [L, C, H] = color.match(/[\d.]+/g).map(Number);
  return [L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180)];
}

/* `amount` of one color over another, mixed in OKLab as a pill's wash is. */
function wash(top, under, amount) {
  const [a, b] = [lab(top), lab(under)];
  const [L, x, y] = a.map((v, i) => v * amount + b[i] * (1 - amount));
  return `oklch(${L} ${Math.hypot(x, y)} ${((Math.atan2(y, x) * 180) / Math.PI + 360) % 360})`;
}

/* The field that ticket.css makes of a brand. */
function field(brand, scheme) {
  const [, , L, factor, cap] = ticketCss.match(
    new RegExp(String.raw`--lm-field: light-dark\(\s*${scheme === "light" ? "" : String.raw`[^\n]+\n\s*`}(oklch\(from var\(--lm-brand\) ([\d.]+) min\(c \* ([\d.]+), ([\d.]+)\) h\))`),
  );
  const [, C, H] = brand.match(/[\d.]+/g).map(Number);
  return `oklch(${L} ${Math.min(C * factor, cap)} ${H})`;
}

test("colors are OKLCH, and no token of the theme is declared again", () => {
  assert.doesNotMatch(ticketCss.replace(/#0000|#000/g, ""), /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  const theme = readTokens(tokensCss);
  for (const name of readTokens(ticketCss).keys()) assert.ok(!theme.has(name), `${name} is the ticket look's own`);
});

test("only tokens that exist are read", () => {
  const defined = new Set(`${tokensCss}${ticketCss}`.match(/--lm-[\w-]+(?=:)/g));
  for (const [, name] of ticketCss.matchAll(/var\((--lm-[\w-]+)\)/g)) assert.ok(defined.has(name), `${name} is defined`);
});

test("text on tickets, sheets, pills and tints meets WCAG AA", () => {
  const map = readTokens(ticketCss);
  const papers = ["--lm-sheet", "--lm-sheet-raised", "--lm-sheet-sunk", "--lm-sheet-float", "--lm-ticket"];
  const pairs = [["--lm-on-brand", "--lm-brand"], ["--lm-on-brand", "--lm-brand-hover"], ["--lm-brand-ink", "--lm-brand-wash"]];
  for (const paper of papers) pairs.push(["--lm-sheet-ink", paper], ["--lm-sheet-muted", paper]);
  for (const tint of tints) pairs.push(["--lm-on-tint", tint]);
  for (const scheme of ["light", "dark"]) {
    for (const [fg, bg] of pairs) {
      const ratio = contrast(resolve(map, fg, scheme), resolve(map, bg, scheme));
      assert.ok(ratio >= 4.5, `${scheme}: ${fg} on ${bg} is ${ratio.toFixed(2)}`);
    }
    for (const state of states) {
      for (const paper of ["--lm-sheet", "--lm-sheet-raised", "--lm-ticket"]) {
        const [ink, under] = [resolve(map, state, scheme), resolve(map, paper, scheme)];
        const ratio = contrast(ink, wash(ink, under, 0.11));
        assert.ok(ratio >= 4.5, `${scheme}: a ${state} pill on ${paper} is ${ratio.toFixed(2)}`);
      }
    }
  }
});

test("any brand makes a field that white reads on and that the sheet stands out from", () => {
  const map = readTokens(ticketCss);
  for (const scheme of ["light", "dark"]) {
    const sheet = resolve(map, "--lm-sheet", scheme);
    for (let hue = 0; hue < 360; hue += 15) {
      for (const brand of [`oklch(0.58 0.2 ${hue})`, `oklch(0.88 0.12 ${hue})`, `oklch(0.25 0 ${hue})`]) {
        const color = field(brand, scheme);
        for (const ink of ["--lm-on-field", "--lm-on-field-muted"]) {
          assert.ok(contrast(resolve(map, ink, scheme), color) >= 4.5, `${scheme}: ${ink} on the field of ${brand}`);
        }
        assert.ok(contrast(sheet, color) >= 1.35, `${scheme}: the torn edge shows on the field of ${brand}`);
      }
    }
  }
});

test("tints numbered in turn are told apart", () => {
  const map = readTokens(ticketCss);
  for (const scheme of ["light", "dark"]) {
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
  const names = ["ticket", "torn", "drawing", "pill", "pill-ok", "pill-warn", "pill-bad", "pill-off", "pill-info", ...tints.map((t) => t.slice(5)), "bg-field", "text-on-field", "bg-ticket", "text-title", "text-section"];
  const css = await build(names, entries);
  for (const name of names) assert.match(css, new RegExp(String.raw`\.${name} \{`), name);
  assert.match(css, /\.bg-field \{\s*background-color: var\(--lm-field\);/);
  assert.doesNotMatch(css, /@variant/);
  assert.match(css, /brightness\(0\.92\)/);
});

test("the theme alone has none of it", async () => {
  assert.doesNotMatch(await build(["ticket", "bg-field", "tint-1"]), /\.(ticket|bg-field|tint-1)\b/);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { build, contrast, readTokens, resolve, themeCss, tokensCss } from "./tokens.js";

test("tokens.css is plain CSS", () => {
  assert.doesNotMatch(tokensCss, /@(theme|utility|apply|custom-variant|variant|plugin|source)\b/);
});

test("every token sits in the theme layer", () => {
  const code = tokensCss.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  assert.ok(code.startsWith("@layer theme {") && code.endsWith("}"), "tokens.css is one @layer theme block");
  assert.equal(code.match(/@layer/g).length, 1);
});

test("colors are opaque OKLCH or OKLCH with alpha", () => {
  assert.doesNotMatch(tokensCss, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});

test("theme.css only reads tokens that exist", () => {
  const defined = new Set(tokensCss.match(/--lm-[\w-]+(?=:)/g));
  for (const [, name] of themeCss.matchAll(/var\((--lm-[\w-]+)\)/g)) {
    assert.ok(defined.has(name), `${name} is defined in tokens.css`);
  }
});

test("text and fills meet WCAG AA in both schemes", () => {
  const map = readTokens();
  const pairs = [
    ["--lm-ink", "--lm-background", 4.5],
    ["--lm-ink", "--lm-surface", 4.5],
    ["--lm-ink", "--lm-sunk", 4.5],
    ["--lm-muted", "--lm-background", 4.5],
    ["--lm-muted", "--lm-surface", 4.5],
    ["--lm-muted", "--lm-sunk", 4.5],
    ["--lm-accent-ink", "--lm-background", 4.5],
    ["--lm-accent-ink", "--lm-surface", 4.5],
    ["--lm-on-accent", "--lm-accent", 4.5],
    ["--lm-on-accent", "--lm-accent-hover", 4.5],
    ["--lm-on-danger", "--lm-danger", 4.5],
    ["--lm-danger", "--lm-background", 4.5],
    ["--lm-danger", "--lm-surface", 4.5],
    ["--lm-success", "--lm-background", 4.5],
    ["--lm-success", "--lm-surface", 4.5],
    ["--lm-warning", "--lm-background", 4.5],
    ["--lm-warning", "--lm-surface", 4.5],
    ["--lm-focus", "--lm-background", 3],
    ["--lm-focus", "--lm-surface", 3],
  ];
  for (const scheme of ["light", "dark"]) {
    for (const [fg, bg, min] of pairs) {
      const ratio = contrast(resolve(map, fg, scheme), resolve(map, bg, scheme));
      assert.ok(ratio >= min, `${scheme}: ${fg} on ${bg} is ${ratio.toFixed(2)}, needs ${min}`);
    }
  }
});

test("neutral belongs to the theme", async () => {
  const css = await build(["bg-neutral-50", "bg-neutral-950", "bg-neutral-1000"]);
  assert.doesNotMatch(css, /\.bg-neutral-(50|950)\b/);
  assert.match(css, /\.bg-neutral-1000 \{\s*background-color: var\(--lm-neutral-1000\);/);
});

test("utilities read the tokens at run time", async () => {
  const css = await build(["bg-background", "rounded-sm", "material-small", "material-modal", "text-heading-32"]);
  assert.match(css, /\.bg-background \{\s*background-color: var\(--lm-background\);/);
  assert.match(css, /\.rounded-sm \{\s*border-radius: calc\(var\(--lm-radius\) \* 0\.75\);/);
  assert.match(css, /\.material-small \{[^}]*border-radius: calc\(var\(--lm-radius\) \* 0\.75\);/);
  assert.match(css, /\.material-modal \{[^}]*border-radius: calc\(var\(--lm-radius\) \* 1\.5\);/);
  assert.match(css, /letter-spacing: var\(--tw-tracking, calc\(-0\.02em \* var\(--lm-tracking-scale\)\)\)/);
});

test("dark: is scoped to the nearest scheme", async () => {
  const css = await build(["dark:bg-surface"]);
  const scope = String.raw`@scope \(.dark, \[data-theme="dark"\]\) to \(.light, \[data-theme="light"\]\)`;
  assert.match(css, new RegExp(String.raw`${scope} \{\s*\.dark\\:bg-surface:where\(:scope, :scope \*\)`));
  assert.match(
    css,
    /@media \(prefers-color-scheme: dark\) \{\s*@scope \(:root:not\(\.light, \[data-theme="light"\]\)\) to \(\.light, \[data-theme="light"\]\)/,
  );
});

test("the scheme scopes match between the tokens and dark:", () => {
  for (const selector of [".light", ".dark", '[data-theme="light"]', '[data-theme="dark"]']) {
    assert.ok(tokensCss.includes(`${selector}`), `tokens.css declares ${selector}`);
    assert.ok(themeCss.includes(`${selector}`), `theme.css matches ${selector}`);
  }
});

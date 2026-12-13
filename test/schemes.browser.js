/*
 * Renders nested scheme scopes in Chromium, Firefox, and WebKit under a light
 * and a dark system scheme. Runs on the CSS as written, and after Lightning CSS
 * rewrites light-dark() for older browsers, as Vite and Next.js do.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { transform } from "lightningcss";
import { chromium, firefox, webkit } from "playwright";
import { build, readTokens, resolve } from "./tokens.js";

const probe = "bg-sunk text-accent-ink shadow-small [--scheme:light] dark:[--scheme:dark]";
const box = (id, scope = "") => `<div id="${id}" class="${scope} ${probe}">${id}</div>`;
const page = `
  ${box("root")}
  ${box("dark-self", "dark")}
  <section class="dark">
    ${box("dark")}
    <section class="light">
      ${box("light-in-dark")}
      <section data-theme="dark">${box("dark-in-light-in-dark")}</section>
    </section>
  </section>
  <section class="light">
    ${box("light")}
    <section class="dark">${box("dark-in-light")}</section>
  </section>
  <section data-theme="dark">
    ${box("data-dark")}
    <section data-theme="light">${box("data-light-in-dark")}</section>
  </section>`;

/* Where each box should be dark, given the scheme of the document itself. */
const expected = (documentScheme) => ({
  root: documentScheme,
  "dark-self": "dark",
  dark: "dark",
  "light-in-dark": "light",
  "dark-in-light-in-dark": "dark",
  light: "light",
  "dark-in-light": "dark",
  "data-dark": "dark",
  "data-light-in-dark": "light",
});

const map = readTokens();
const source = await build([...probe.split(" "), "bg-accent", "rounded-md"]);
const lowered = transform({
  filename: "theme.css",
  code: Buffer.from(source),
  minify: true,
  // Tailwind CSS 4's own browser floor; none of these support light-dark().
  targets: { chrome: 111 << 16, safari: (16 << 16) | (4 << 8), firefox: 128 << 16 },
}).code.toString();

test("the lowered build rewrites light-dark() and keeps @scope", () => {
  assert.match(lowered, /--lightningcss-dark/);
  assert.doesNotMatch(lowered, /light-dark\(/);
  assert.match(lowered, /@scope/);
});

/* Reads a box's colors as sRGB through a canvas, so any color syntax compares equal. */
function readBox(id) {
  const element = document.getElementById(id);
  const style = getComputedStyle(element);
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const toRgb = (color) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(",");
  };
  // Tailwind puts its own empty rings first. Of the theme's two 1px rings, the second is the page background.
  const rings = style.boxShadow.split(/,(?![^(]*\))/).filter((shadow) => shadow.trim().endsWith("0px 0px 0px 1px"));
  const ring = rings[1].match(/[a-z]+\([^)]*\)|#[0-9a-f]+/i)[0];
  return {
    scheme: style.getPropertyValue("--scheme").trim(),
    background: toRgb(style.backgroundColor),
    color: toRgb(style.color),
    ring: toRgb(ring),
  };
}

for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  describe(name, () => {
    let browser;
    before(async () => {
      browser = await engine.launch();
    });
    after(async () => {
      await browser?.close();
    });

    async function open(colorScheme, html) {
      const context = await browser.newContext({ colorScheme });
      const tab = await context.newPage();
      await tab.setContent(html);
      return { context, tab };
    }

    /*
     * Playwright's WebKit forces every color dark under a dark emulated system,
     * even the Canvas system color inside `color-scheme: light`. Safari itself
     * honors color-scheme; only native light-dark() is affected, so those cases
     * are skipped where the emulation cannot show them.
     */
    async function emulationIgnoresColorScheme(tab) {
      return tab.evaluate(() => {
        const element = document.createElement("i");
        element.style.cssText = "color-scheme: light; background-color: Canvas";
        document.body.append(element);
        const { backgroundColor } = getComputedStyle(element);
        element.remove();
        return backgroundColor !== "rgb(255, 255, 255)";
      });
    }

    async function rgbOf(tab, color) {
      return tab.evaluate((value) => {
        const context = document.createElement("canvas").getContext("2d");
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(",");
      }, color);
    }

    for (const [label, css] of [
      ["source", source],
      ["lowered", lowered],
    ]) {
      for (const system of ["light", "dark"]) {
        for (const forced of ["", "light", "dark"]) {
          test(`${label} CSS, ${system} system, document ${forced || "unforced"}`, async (t) => {
            const { context, tab } = await open(
              system,
              `<!doctype html><html class="${forced}"><style>${css}</style><body>${page}</body></html>`,
            );
            if (label === "source" && (await emulationIgnoresColorScheme(tab))) {
              await context.close();
              t.skip("this engine's dark emulation ignores color-scheme, even for system colors");
              return;
            }
            for (const [id, scheme] of Object.entries(expected(forced || system))) {
              const actual = await tab.evaluate(readBox, id);
              assert.equal(actual.scheme, scheme, `#${id} dark: variant`);
              assert.equal(actual.background, await rgbOf(tab, resolve(map, "--lm-sunk", scheme)), `#${id} background`);
              assert.equal(actual.color, await rgbOf(tab, resolve(map, "--lm-accent-ink", scheme)), `#${id} text`);
              assert.equal(actual.ring, await rgbOf(tab, resolve(map, "--lm-background", scheme)), `#${id} shadow ring`);
            }
            await context.close();
          });
        }
      }
    }

    test("page CSS overrides tokens regardless of order", async () => {
      // The override comes first; the theme layer still loses to it.
      const override = `
        :root { --lm-radius: 20px; }
        :root, .light, .dark, [data-theme="light"], [data-theme="dark"] {
          --lm-accent-700: light-dark(oklch(0.5 0.15 250), oklch(0.8 0.1 250));
        }`;
      const { context, tab } = await open(
        "light",
        `<!doctype html><style>${override}</style><style>${source}</style>
         <div id="a" class="bg-accent rounded-md"></div>
         <div class="dark"><div id="b" class="bg-accent rounded-md"></div></div>`,
      );
      const read = (id) =>
        tab.evaluate((id) => {
          const { backgroundColor, borderTopLeftRadius } = getComputedStyle(document.getElementById(id));
          return { backgroundColor, borderTopLeftRadius };
        }, id);
      const [a, b] = [await read("a"), await read("b")];
      assert.equal(a.borderTopLeftRadius, "20px");
      assert.equal(await rgbOf(tab, a.backgroundColor), await rgbOf(tab, "oklch(0.5 0.15 250)"));
      assert.equal(await rgbOf(tab, b.backgroundColor), await rgbOf(tab, "oklch(0.8 0.1 250)"));
      await context.close();
    });
  });
}

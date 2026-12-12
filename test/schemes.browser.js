/*
 * Renders nested `.light` and `.dark` scopes in Chromium under a light and a
 * dark system scheme. Runs twice: on the CSS as written, and after Lightning
 * CSS rewrites light-dark() for older browsers, as Vite and Next.js do.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { transform } from "lightningcss";
import { chromium } from "playwright";
import { build, readTokens, resolve, rgb } from "./tokens.js";

const probe = "bg-sunk text-accent-ink shadow-small";
const html = `
  <div id="root" class="${probe}">root</div>
  <section class="dark">
    <div id="dark" class="${probe}">dark</div>
    <section class="light"><div id="light-in-dark" class="${probe}">light in dark</div></section>
  </section>
  <section class="light">
    <div id="light" class="${probe}">light</div>
    <section class="dark"><div id="dark-in-light" class="${probe}">dark in light</div></section>
  </section>`;

const map = readTokens();
const source = await build(probe.split(" "));
const lowered = transform({
  filename: "theme.css",
  code: Buffer.from(source),
  minify: true,
  // Tailwind CSS 4's own browser floor; none of these support light-dark().
  targets: { chrome: 111 << 16, safari: (16 << 16) | (4 << 8), firefox: 128 << 16 },
}).code.toString();

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

test("the lowered build really rewrites light-dark()", () => {
  assert.match(lowered, /--lightningcss-dark/);
  assert.doesNotMatch(lowered, /light-dark\(/);
});

for (const [label, css] of [["source", source], ["lowered", lowered]]) {
  for (const system of ["light", "dark"]) {
    test(`${label} CSS, ${system} system`, async () => {
      const context = await browser.newContext({ colorScheme: system });
      const page = await context.newPage();
      await page.setContent(`<!doctype html><style>${css}</style>${html}`);
      const expected = {
        root: system,
        dark: "dark",
        "light-in-dark": "light",
        light: "light",
        "dark-in-light": "dark",
      };
      for (const [id, scheme] of Object.entries(expected)) {
        const style = await page.$eval(`#${id}`, (element) => {
          const { backgroundColor, color, boxShadow } = getComputedStyle(element);
          return { backgroundColor, color, boxShadow };
        });
        assert.equal(style.backgroundColor, rgb(resolve(map, "--lm-sunk", scheme)), `#${id} background`);
        assert.equal(style.color, rgb(resolve(map, "--lm-accent-ink", scheme)), `#${id} text`);
        assert.ok(
          style.boxShadow.includes(rgb(resolve(map, "--lm-background", scheme))),
          `#${id} shadow rings on the ${scheme} background: ${style.boxShadow}`,
        );
      }
      await context.close();
    });
  }
}

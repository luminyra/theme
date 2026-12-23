/*
 * Paints the look of the consoles in Chromium, Firefox, and WebKit, as written
 * and after Lightning CSS rewrites light-dark(): white bars and cards on a page
 * that is not, in nested schemes; the brand that a console or its user picks;
 * and the product's drawing, whole, with its corners rounded.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { transform } from "lightningcss";
import { chromium, firefox, webkit } from "playwright";
import { build } from "./tokens.js";

const source = await build(["bg-bar", "bg-sheet", "bg-brand", "picture"], ["theme.css", "console.css"]);
const lowered = transform({
  filename: "console.css",
  code: Buffer.from(source),
  targets: { chrome: 111 << 16, safari: (16 << 16) | (4 << 8), firefox: 128 << 16 },
}).code.toString();

// The page at the left, the bar in the middle and the brand at the right.
const row = '<div class="row"><i class="bg-sheet"></i><i class="bg-bar"></i><i class="bg-brand"></i></div>';
const red = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="#f00"/></svg>')}`;
const html = (css) => `<!doctype html><html class="light"><style>${css}
  body { margin: 0; background: #0f0 }
  .row { display: flex } .row i { width: 40px; height: 40px }
  .green { --lm-brand: oklch(0.6 0.15 150) }
</style><body>${row}<div class="dark">${row}<div class="light">${row}</div></div><div class="green">${row}</div>
<img class="picture" src="${red}" width="80" height="60" style="width:80px"><div class="dark"><img class="picture" src="${red}" width="80" height="60" style="width:80px"></div></body></html>`;

for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  describe(name, () => {
    for (const [label, css] of Object.entries({ source, lowered })) {
      test(`${label} CSS`, async () => {
        const browser = await engine.launch();
        try {
          const page = await browser.newPage({ viewport: { width: 200, height: 280 }, colorScheme: "light" });
          await page.setContent(html(css));
          const shot = `data:image/png;base64,${(await page.screenshot()).toString("base64")}`;
          const points = [0, 40, 80, 120].flatMap((y) => [20, 60, 100].map((x) => [x, y + 20])).concat([[40, 190], [1, 161], [40, 250]]);
          const at = await page.evaluate(async ([src, points]) => {
            const image = new Image();
            image.src = src;
            await image.decode();
            const context = Object.assign(document.createElement("canvas"), { width: 200, height: 280 }).getContext("2d");
            context.drawImage(image, 0, 0, 200, 280);
            return points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data].slice(0, 3));
          }, [shot, points]);
          const sum = (c) => c[0] + c[1] + c[2];
          const [sheet, bar, brand, darkSheet, darkBar, , againSheet, againBar, againBrand, , greenBar, green, picture, corner, dimmed] = at;
          assert.deepEqual(bar, [255, 255, 255], "the bar is white");
          assert.ok(sum(sheet) < 755 && sum(sheet) > 725 && sheet[2] >= sheet[0], `the page is a cool shade off it: ${sheet}`);
          assert.ok(brand[2] > brand[1] && brand[1] > brand[0], `the brand is blue: ${brand}`);
          assert.ok(sum(darkSheet) < 90 && sum(darkBar) > sum(darkSheet), `in the dark the bar is lighter than the page: ${darkBar}, ${darkSheet}`);
          assert.ok(Math.max(...darkBar) - Math.min(...darkBar) < 8 && darkBar[2] >= darkBar[0], `and neutral, not brown: ${darkBar}`);
          assert.deepEqual([againSheet, againBar, againBrand], [sheet, bar, brand], "the nearest scheme wins");
          assert.ok(green[1] > green[0] && green[1] > green[2], `the brand can be another: ${green}`);
          assert.deepEqual(greenBar, bar, "which leaves the bar as it was");
          assert.ok(picture[0] > 250 && picture[1] < 5, `the drawing is as it was drawn: ${picture}`);
          assert.ok(corner[1] > 200, `but for its corners: ${corner}`);
          assert.ok(dimmed[0] < 235 && dimmed[0] > 150, `and dimmed in the dark: ${dimmed}`);
        } finally {
          await browser.close();
        }
      });
    }
  });
}

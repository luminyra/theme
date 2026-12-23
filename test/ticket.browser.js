/*
 * Paints the ticket look in Chromium, Firefox, and WebKit: the field follows
 * the brand in nested schemes, as written and after Lightning CSS rewrites
 * light-dark(), and a ticket is notched where its perforation runs.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { transform } from "lightningcss";
import { chromium, firefox, webkit } from "playwright";
import { build } from "./tokens.js";

const source = await build(["bg-field", "ticket", "bg-ticket"], ["theme.css", "ticket.css"]);
const lowered = transform({
  filename: "ticket.css",
  code: Buffer.from(source),
  targets: { chrome: 111 << 16, safari: (16 << 16) | (4 << 8), firefox: 128 << 16 },
}).code.toString();

const box = '<i class="bg-field" style="display:block;width:40px;height:40px"></i>';
const html = (css) => `<!doctype html><html class="light"><style>${css}
  body { margin: 0; background: #0f0 }
  .green { --lm-brand: oklch(0.6 0.15 150) }
</style><body>${box}<div class="dark">${box}<div class="light">${box}</div></div><div class="light green">${box}</div>
<div class="ticket" style="--notch:10px;--stub:60px;width:200px;height:60px;background:#f00"></div></body></html>`;

for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  describe(name, () => {
    for (const [label, css] of Object.entries({ source, lowered })) {
      test(`${label} CSS`, async () => {
        const browser = await engine.launch();
        try {
          const page = await browser.newPage({ viewport: { width: 200, height: 240 }, colorScheme: "light" });
          await page.setContent(html(css));
          const shot = `data:image/png;base64,${(await page.screenshot()).toString("base64")}`;
          const at = await page.evaluate(async (src) => {
            const image = new Image();
            image.src = src;
            await image.decode();
            const context = Object.assign(document.createElement("canvas"), { width: 200, height: 240 }).getContext("2d");
            context.drawImage(image, 0, 0, 200, 240);
            return [[20, 20], [20, 60], [20, 100], [20, 140], [60, 163], [60, 217], [60, 190], [120, 163]].map(([x, y]) => [...context.getImageData(x, y, 1, 1).data].slice(0, 3));
          }, shot);
          const [light, dark, again, green, top, bottom, middle, edge] = at;
          const sum = (c) => c[0] + c[1] + c[2];
          assert.ok(light[2] > light[1] && light[2] > light[0], `the field is blue: ${light}`);
          assert.ok(sum(dark) < sum(light) - 40, `the dark field is deeper: ${dark}`);
          assert.deepEqual(again, light, "the nearest scheme wins");
          assert.ok(green[1] > green[0] && green[1] > green[2], `the field follows the brand: ${green}`);
          for (const notch of [top, bottom]) assert.ok(notch[1] > 200 && notch[0] < 60, `a notch is cut out: ${notch}`);
          for (const paper of [middle, edge]) assert.ok(paper[0] > 200 && paper[1] < 60, `the rest is not: ${paper}`);
        } finally {
          await browser.close();
        }
      });
    }
  });
}

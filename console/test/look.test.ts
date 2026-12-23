import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { keepLanguage, keepScheme, lookParams, openLook, pickedLanguage, pickedScheme } from "../src/lib/look.ts";

const kept = new Map<string, string>();
const open = (search = "", name = "x") => {
  Object.assign(globalThis, { window: { location: { search } } });
  openLook(name);
};
Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) } });
beforeEach(() => kept.clear());

test("while nothing is picked, ward is only asked to answer in kind", () => {
  open();
  assert.deepEqual([pickedLanguage(), pickedScheme()], [null, null]);
  assert.deepEqual(lookParams(), { ui_theme: "" });
  assert.equal(kept.size, 0, "what the browser asks for is not kept as a pick");
});

test("what is picked goes to ward, by ward's names", () => {
  open();
  keepLanguage("zh");
  keepScheme("dark");
  assert.deepEqual(lookParams(), { ui_theme: "dark", ui_locales: "zh-CN" });
  open("", "y");
  assert.deepEqual(lookParams(), { ui_theme: "" }, "each console at an origin has its own");
});

test("what was picked at ward comes back with the sign-in, also one that failed", () => {
  for (const [result, language, scheme] of [["code=c", "zh", "dark"], ["error=access_denied", "en", "system"]]) {
    open(`?${result}&state=s&ui_locales=${language === "zh" ? "zh-CN" : "en"}&ui_theme=${scheme}`);
    assert.deepEqual([pickedLanguage(), pickedScheme()], [language, scheme]);
  }
});

test("an address that is no answer of ward's, or names no look there is, changes nothing", () => {
  keepScheme("light");
  for (const search of ["?ui_locales=zh-CN&ui_theme=dark", "?code=c&ui_theme=dark", "?code=c&state=s&ui_theme=sepia&ui_locales=fr", "?code=c&state=s&ui_theme=&ui_locales=", '?code=c&state=s&ui_theme="><script>']) {
    open(search);
    assert.deepEqual([pickedLanguage(), pickedScheme()], [null, "light"], search);
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";

import { createInstance } from "i18next";

import { SignInError } from "../src/lib/sign-in-error.ts";
import { addText, pageText, setPageText, texts } from "../src/lib/text.ts";

test("every console on a page keeps its own texts, and the page's comes last", async () => {
  assert.equal(new SignInError("unreachable").message, "unreachable");
  const [page, one] = [createInstance(), createInstance()];
  await page.init({ lng: "en", resources: { en: { translation: { title: "Page", login: { errors: { unreachable: "ward is away" } } } } } });
  await one.init({ lng: "en", resources: { en: { translation: { title: "One" } } } });
  setPageText(page);
  addText(page);
  addText(one);
  addText(one);
  assert.deepEqual(texts(), [one, page]);
  assert.equal(pageText(), page);
  assert.deepEqual(texts().map((i) => i.t("title" as "nav.menu")), ["One", "Page"]);
  assert.equal(new SignInError("unreachable").message, "ward is away");
});

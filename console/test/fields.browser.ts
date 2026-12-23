/*
 * Fields, the buttons next to them and the date pickers of the built preview:
 * their sizes, their states, the keyboard and both languages. Run the build
 * first.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";

import { serve } from "./serve.ts";

let browser: Browser;
let site: Awaited<ReturnType<typeof serve>>;
before(async () => {
  [browser, site] = await Promise.all([chromium.launch(), serve()]);
});
after(async () => {
  await browser.close();
  site.close();
});

async function open(look: BrowserContextOptions = {}) {
  const context = await browser.newContext({ locale: "en-US", viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce", ...look });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(2026, 4, 20, 12));
  await page.goto(`${site.url}#/forms`);
  await page.locator("#days").waitFor();
  return { page, close: () => context.close() };
}

const css = (page: Page, selector: string, name: string) => page.locator(selector).evaluate((e, n) => getComputedStyle(e).getPropertyValue(n), name);
const height = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())?.height;

test("a field and the button next to it are of one height", async () => {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const { page, close } = await open({ viewport });
    const row = page.locator("div:has(> input[placeholder=Search]):has(> button)");
    const [field, button] = await row.locator("> *").evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
    assert.equal(field, button);
    assert.equal(await height(page, "#wrong"), await height(page, "#days"));
    await close();
  }
});

test("a phone does not zoom in on a field", async () => {
  const { page, close } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const sizes = await page.locator("input:not([type=checkbox]):not([aria-hidden=true]), textarea, .control").evaluateAll((all) => all.map((e) => Number.parseFloat(getComputedStyle(e).fontSize)));
  assert.ok(sizes.length > 5);
  assert.ok(sizes.every((s) => s >= 16), `${sizes}`);
  await close();
});

test("each state of a field looks its own", async () => {
  for (const colorScheme of ["light", "dark"] as const) {
    const { page, close } = await open({ colorScheme });
    const edge = (id: string) => css(page, id, "border-top-color");
    const plain = await edge("#days");
    assert.notEqual(await edge("#wrong"), plain);
    assert.notEqual(await css(page, "#off", "background-color"), await css(page, "#days", "background-color"));
    assert.notEqual(await css(page, "#off", "color"), await css(page, "#kept", "color"));
    await page.locator("#days").hover();
    await page.waitForFunction((was) => getComputedStyle(document.querySelector("#days") as Element).borderTopColor !== was, plain);
    await close();
  }
});

test("who asks for more contrast gets a darker edge", async () => {
  const { page, close } = await open();
  const plain = await css(page, "#days", "border-top-color");
  await page.emulateMedia({ contrast: "more" });
  await page.waitForFunction((was) => getComputedStyle(document.querySelector("#days") as Element).borderTopColor !== was, plain);
  await close();
});

test("a wrong field says why to a screen reader", async () => {
  const { page, close } = await open();
  await page.getByRole("button", { name: "Add item" }).click();
  const dialog = page.getByRole("dialog", { name: "Add item" });
  await dialog.locator("button[type=submit]").click();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");
  const why = await dialog.getByLabel("Name").evaluate((e) => (e.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent).join(" "));
  assert.match(why, /\S/);
  await close();
});

test("a day is picked and cleared from the keyboard", async () => {
  const { page, close } = await open();
  await page.getByRole("button", { name: "Add item" }).click();
  const dialog = page.getByRole("dialog", { name: "Add item" });
  const field = dialog.getByLabel("Expires");
  await field.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.closest("[role=grid]"));
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.locator("[role=grid]").waitFor({ state: "hidden" });
  assert.equal((await field.textContent())?.trim(), "May 21");
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "May 21");
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Clear");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Pick a date");
  // Escape closes the calendar and leaves the dialog open.
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.closest("[role=grid]"));
  await page.keyboard.press("Escape");
  await page.locator("[role=grid]").waitFor({ state: "hidden" });
  assert.ok(await dialog.isVisible());
  await close();
});

test("a range takes two clicks, ends today, and is written in the console's language", async () => {
  for (const [locale, months, written] of [["en-US", ["April 2026", "May 2026"], /May 4\s*–\s*(May )?6/], ["zh-CN", ["2026年4月", "2026年5月"], /5月4日.*6日/]] as const) {
    const { page, close } = await open({ locale });
    await page.locator("#days").click();
    const grids = page.getByRole("grid");
    await grids.first().waitFor();
    assert.deepEqual(await grids.evaluateAll((all) => all.map((e) => e.getAttribute("aria-label"))), months);
    const day = (n: string) => grids.last().getByRole("gridcell").locator("button").filter({ hasText: new RegExp(`^${n}$`) }).first();
    assert.ok(await day("21").isDisabled());
    await day("4").click();
    // The first click keeps the focus, and the arrows go on from it.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await grids.first().waitFor({ state: "hidden" });
    assert.match((await page.locator("#days").textContent()) ?? "", written);
    await close();
  }
});

test("no field is the browser's own date input", async () => {
  const { page, close } = await open();
  assert.equal(await page.locator("input[type=date], input[type=datetime-local]").count(), 0);
  await close();
});

test("a day and a time make a moment, and a time that is none is put back", async () => {
  const { page, close } = await open();
  const time = page.getByRole("textbox", { name: "Time" });
  assert.ok(await time.isDisabled());
  await page.locator("#moment").click();
  await page.getByRole("grid").getByRole("button", { name: /May 22/ }).click();
  assert.equal(await time.inputValue(), "00:00");
  await time.fill("930");
  await time.blur();
  assert.equal(await time.inputValue(), "09:30");
  await time.fill("25:00");
  await time.blur();
  assert.equal(await time.inputValue(), "09:30");
  await close();
});

test("a name in a list may hold a space", async () => {
  const { page, close } = await open();
  const cities = page.locator("#cities");
  await cities.fill("New Delhi");
  await cities.press("Enter");
  await page.getByRole("button", { name: "× New Delhi" }).waitFor();
  await cities.press("Backspace");
  assert.equal(await cities.inputValue(), "New Delhi");
  await close();
});

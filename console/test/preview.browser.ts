/*
 * Opens every page of the built preview in both languages and schemes, on a
 * desktop and a phone, and walks through the parts that move. Run the build
 * first.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";
import { type Browser, chromium, type Page } from "playwright";

import { serve } from "./serve.ts";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const pages = ["", "lists", "lists/alder", "forms", "states", "loading", "base", "sign-in", "booting", "nowhere"];
const looks = [
  { lang: "en", colorScheme: "light", viewport: { width: 1440, height: 900 } },
  { lang: "zh", colorScheme: "dark", viewport: { width: 390, height: 844 } },
  { lang: "zh", colorScheme: "light", viewport: { width: 1024, height: 768 } },
] as const;

let browser: Browser;
let site: Awaited<ReturnType<typeof serve>>;
before(async () => {
  [browser, site] = await Promise.all([chromium.launch(), serve()]);
});
after(async () => {
  await browser.close();
  site.close();
});

// open returns the page with what went wrong on it so far.
async function open(path: string, { lang, ...look }: (typeof looks)[number]) {
  const context = await browser.newContext({ ...look, locale: lang === "zh" ? "zh-CN" : "en-US", reducedMotion: "reduce" });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto(`${site.url}#/${path}`);
  await page.locator("h1").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return { page, problems, close: () => context.close() };
}

async function audit(page: Page) {
  // A color halfway through its transition is nobody's contrast.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));
  // The page's own policy keeps an injected script out, so axe goes in by evaluate.
  await page.evaluate(await readFile(axe, "utf8"));
  return page.evaluate(async () => {
    // @ts-expect-error axe is a global of the script above.
    const { violations } = await axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"],
      rules: {
        // axe measures a checkbox's box, not the wider ::after that takes its clicks.
        "target-size": { enabled: false },
        // An open menu hangs off the body, outside the landmarks, by design.
        region: { enabled: !document.querySelector("[role=menu]") },
      },
    });
    return violations.flatMap((v: { id: string; nodes: { target: string[]; failureSummary: string }[] }) => v.nodes.map((n) => `${v.id} ${n.target}: ${n.failureSummary.split("\n")[1]}`));
  });
}

for (const look of looks) {
  describe(`${look.lang} ${look.colorScheme} ${look.viewport.width}`, () => {
    for (const path of pages) {
      test(`/${path}`, async () => {
        const { page, problems, close } = await open(path, look);
        try {
          assert.equal(await page.locator("html").getAttribute("lang"), look.lang === "zh" ? "zh-CN" : "en");
          assert.equal(await page.locator("h1").count(), 1, "one h1");
          assert.equal(await page.locator("main").count(), 1, "one main");
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing runs off the side");
          assert.deepEqual(problems, []);
          assert.deepEqual(await audit(page), []);
        } finally {
          await close();
        }
      });
    }
  });
}

describe("in use", () => {
  const [desktop, phone] = looks;

  test("a list that failed shows why, and not that it is empty", async () => {
    const { page, close } = await open("lists", desktop);
    const failed = page.getByRole("region", { name: "A list that failed" });
    await failed.getByText("The list could not be read.").waitFor();
    assert.equal(await failed.getByText(/Nothing/).count(), 0);
    await close();
  });

  test("the form holds on to a missing name, then sends", async () => {
    const { page, close } = await open("lists", desktop);
    await page.getByRole("button", { name: "Add item" }).click();
    const dialog = page.getByRole("dialog", { name: "Add item" });
    await dialog.waitFor();
    assert.deepEqual(await audit(page), []);
    await dialog.locator("button[type=submit]").click();
    const name = dialog.getByLabel("Name");
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");
    await name.fill("willow");
    await dialog.locator("button[type=submit]").click();
    await dialog.waitFor({ state: "hidden" });
    await close();
  });

  test("a double click sends once", async () => {
    const { page, close } = await open("forms", desktop);
    const sent = () => page.evaluate(() => performance.getEntriesByName("sent").length);
    await page.getByRole("button", { name: "Add item" }).click();
    const form = page.getByRole("dialog", { name: "Add item" });
    await form.getByLabel("Name").fill("willow");
    await form.locator("button[type=submit]").dblclick();
    await form.waitFor({ state: "hidden" });
    assert.equal(await sent(), 1);
    await page.getByRole("button", { name: "Ask before an action" }).click();
    const confirm = page.getByRole("alertdialog");
    await confirm.getByRole("button").last().dblclick();
    await confirm.getByText("The list could not be read.").waitFor();
    assert.equal(await sent(), 2);
    // After it failed, it may be sent again.
    await confirm.getByRole("button").last().click();
    await page.waitForFunction(() => performance.getEntriesByName("sent").length === 3);
    await close();
  });

  test("a confirmation that failed stays open and says why", async () => {
    const { page, close } = await open("forms", desktop);
    await page.getByRole("button", { name: "Ask before an action" }).click();
    const dialog = page.getByRole("alertdialog").or(page.getByRole("dialog"));
    await dialog.getByRole("button").last().click();
    await dialog.getByText("The list could not be read.").waitFor();
    await close();
  });

  test("the command menu finds a row and opens it from the keyboard", async () => {
    const { page, close } = await open("", desktop);
    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("combobox").fill("alder");
    await page.getByRole("option", { name: /alder/ }).first().waitFor();
    assert.deepEqual(await audit(page), []);
    await page.keyboard.press("Enter");
    await page.waitForURL(/lists\/alder/);
    await page.getByRole("heading", { level: 1, name: "alder" }).waitFor();
    await close();
  });

  test("the sidebar opens over a phone's page and closes on the way", async () => {
    const { page, close } = await open("", phone);
    await page.locator("header button").first().click();
    const link = page.getByRole("dialog").getByRole("link", { name: "表单和对话框" });
    await link.waitFor();
    assert.deepEqual(await audit(page), []);
    await link.click();
    await page.getByRole("heading", { level: 1, name: "表单和对话框" }).waitFor();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await close();
  });

  test("the user menu opens from the keyboard and gives the focus back", async () => {
    const { page, close } = await open("", desktop);
    const user = page.getByRole("button", { name: /Ada Example/ }).first();
    await user.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menu").first().waitFor();
    assert.deepEqual(await audit(page), []);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => /Ada Example/.test(document.activeElement?.textContent + (document.activeElement?.getAttribute("aria-label") ?? "")));
    await close();
  });
});

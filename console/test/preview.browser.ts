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
const pages = ["", "lists", "lists/alder", "forms", "charts", "states", "loading", "base", "sign-in", "booting", "nowhere"];
const looks = [
  { lang: "en", colorScheme: "light", viewport: { width: 1440, height: 900 } },
  { lang: "zh", colorScheme: "dark", viewport: { width: 390, height: 844 } },
  { lang: "zh", colorScheme: "light", viewport: { width: 1024, height: 768 } },
] as const;

let browser: Browser;
let site: Awaited<ReturnType<typeof serve>>;
before(async () => {
  // Hosts of one domain, all of them this machine.
  [browser, site] = await Promise.all([chromium.launch({ args: ["--host-resolver-rules=MAP *.look.test 127.0.0.1"] }), serve()]);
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

  test("an app has its letters until its icon is there, and when it is not", async () => {
    const context = await browser.newContext({ locale: "en-US", reducedMotion: "reduce" });
    const page = await context.newPage();
    let send = () => {};
    const ready = new Promise<void>((done) => (send = done));
    const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    await page.route("**/icon.png", async (route) => {
      await ready;
      await route.fulfill({ contentType: "image/png", body: image, headers: { "Cache-Control": "max-age=60" } });
    });
    await page.goto(`${site.url}?icon=icon.png#/base`, { waitUntil: "commit" });
    const marks = (kind: string) => page.getByTestId(kind).getByRole("img", { name: "Shop" });
    const seen = (kind: string) => marks(kind).evaluateAll((all) => all.map((m) => `${m.getAttribute("data-icon")} ${m.textContent} ${m.getBoundingClientRect().width}x${m.getBoundingClientRect().height}`));
    const letters = (state: string | null) => [48, 40, 28, 20].map((px) => `${state} S ${px}x${px}`);
    await marks("withIcon").first().waitFor();
    assert.deepEqual(await seen("withIcon"), letters("missing"));
    assert.deepEqual(await seen("withoutIcon"), letters(null));
    send();
    await page.waitForFunction(() => document.querySelectorAll("[data-icon=shown]").length === 4);
    assert.deepEqual(await seen("withIcon"), letters("shown").map((x) => x.replace(" S ", "  ")));
    assert.deepEqual(await seen("lostIcon"), letters("missing"));
    await context.close();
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

  test("what a confirmation shows starts where its title does", async () => {
    for (const [look, indent] of [[looks[0], 64], [looks[1], 0]] as const) {
      const { page, problems, close } = await open("forms", look);
      await page.getByRole("button", { name: /Ask with details|带明细的确认/ }).click();
      const dialog = page.getByRole("alertdialog");
      // The audit waits for the dialog to finish opening, so what follows is measured at rest.
      assert.deepEqual(await audit(page), []);
      const left = (slot: string) => dialog.locator(slot).evaluate((e) => {
        const text = document.createRange();
        text.selectNodeContents(e);
        return Math.round(text.getBoundingClientRect().left);
      });
      const facts = await left("dl");
      // On a phone the title is centred over what follows it.
      if (indent) assert.equal(await left("[data-slot=alert-dialog-title]"), facts);
      assert.equal(facts - await dialog.locator("[data-slot=alert-dialog-header]").evaluate((e) => Math.round(e.getBoundingClientRect().left)), indent);
      assert.deepEqual(problems, []);
      await close();
    }
  });

  test("the flow is walked by the arrows, lights a whole way, and opens and closes a node", async () => {
    const { page, problems, close } = await open("charts", desktop);
    const flow = page.getByRole("group", { name: "Shops, routes and warehouses" });
    const node = (name: RegExp) => flow.getByRole("button", { name });
    // One stop in the page's order; the arrows do the rest.
    assert.equal(await flow.locator("button[tabindex='0']").count(), 1);
    await node(/^north\.example/).focus();
    await page.keyboard.press("ArrowRight");
    assert.match(await page.evaluate(() => document.activeElement!.textContent!), /^\/orders/);
    await page.keyboard.press("ArrowRight");
    assert.match(await page.evaluate(() => document.activeElement!.textContent!), /^oak/);
    // What does not lead to it is dimmed, and what does is not.
    await page.waitForFunction(() => {
      const dim = [...document.querySelectorAll("[role=group] button[data-tone]")].filter((e) => getComputedStyle(e).opacity === "0.3").map((e) => e.textContent!);
      return dim.length === 6 && !dim.some((x) => /^(oak|north|\/orders\D*[0-9])/.test(x) && !x.startsWith("/orders/south"));
    });
    await page.keyboard.press("Enter");
    const detail = page.getByRole("dialog", { name: "oak" });
    await detail.waitFor();
    assert.deepEqual(await audit(page), []);
    await page.keyboard.press("Escape");
    await detail.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.textContent?.startsWith("oak"));
    assert.deepEqual(problems, []);
    await close();
  });

  test("a search and a filter leave the ways of what they find, and say when nothing is", async () => {
    const { page, close } = await open("charts", desktop);
    const flow = page.getByRole("group", { name: "Shops, routes and warehouses" });
    const search = page.getByRole("textbox", { name: "Search the flow" });
    await search.fill("returns");
    await flow.getByRole("button", { name: /^\/orders/ }).waitFor({ state: "detached" });
    assert.equal(await flow.getByRole("button", { name: /^\/returns/ }).count(), 1);
    await search.fill("no such thing");
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await page.getByRole("button", { name: /^Problems/ }).click();
    assert.equal(await flow.getByRole("button", { name: /^elm/ }).count(), 1);
    assert.equal(await flow.getByRole("button", { name: /^oak/ }).count(), 0);
    await page.getByRole("radio", { name: "Table" }).or(page.getByRole("button", { name: "Table" })).click();
    await page.getByRole("cell", { name: "/returns" }).waitFor();
    await close();
  });

  test("a flow settles on one view at every width, and cuts no name", async () => {
    const { page, close } = await open("charts", desktop);
    const region = page.getByRole("group", { name: "Shops, routes and warehouses" });
    await region.waitFor();
    const restless: number[] = [];
    const cut: string[] = [];
    let drawn = 0;
    let wrapped = 0;
    for (let width = 540; width <= 1000; width += 10) {
      await page.setViewportSize({ width, height: 900 });
      const changes = await page.evaluate(async () => {
        const rest = (ms: number) => new Promise((done) => setTimeout(done, ms));
        await rest(80);
        let n = 0;
        const watch = new MutationObserver((ms) => (n += ms.length));
        watch.observe(document.querySelector("main")!, { childList: true, subtree: true });
        await rest(120);
        watch.disconnect();
        return n;
      });
      if (changes) restless.push(width);
      if ((await region.count()) === 0) continue;
      drawn++;
      const names = await region.locator("[data-tone] > span > span:first-child").evaluateAll((els) => els.map((e) => ({ name: e.textContent, cut: e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight, lines: Math.round(e.clientHeight / 16.25) })));
      cut.push(...names.filter((n) => n.cut).map((n) => `${width}: ${n.name}`));
      if (names.some((n) => n.lines === 2)) wrapped++;
    }
    assert.deepEqual(restless, []);
    assert.deepEqual(cut, []);
    assert.ok(wrapped > 0 && wrapped < drawn, "a long name takes two lines where there is no room for one");
    assert.ok(drawn > 0 && drawn < 47, "the widths tried have the graph and the rows");
    await close();
  });

  test("a phone has the flow as rows", async () => {
    const { page, close } = await open("charts", phone);
    await page.getByRole("cell", { name: "/orders" }).first().waitFor();
    assert.equal(await page.getByRole("group", { name: /Shops|门店/ }).count(), 0);
    await close();
  });

  test("the charts hold in every theme color", async () => {
    const { page, close } = await open("charts", desktop);
    for (const accent of ["butter", "violet", "green", "rose"]) {
      await page.evaluate((a) => (document.documentElement.dataset.accent = a), accent);
      assert.deepEqual(await audit(page), [], accent);
    }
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

  test("the crumbs stand in the top bar, on one line, and a phone has the way back instead", async () => {
    for (const width of [1440, 1024, 768]) {
      const { page, close } = await open("lists/alder", { ...desktop, viewport: { width, height: 900 } } as never);
      const crumbs = page.locator("header").getByRole("navigation", { name: "Breadcrumb" });
      assert.ok((await crumbs.boundingBox())!.height < 30, String(width));
      assert.equal(await page.locator("header").evaluate((e) => e.scrollWidth - e.clientWidth), 0, String(width));
      await close();
    }
    const { page, close } = await open("lists/alder", phone);
    assert.ok(await page.getByRole("main").getByRole("link", { name: "列表" }).isVisible());
    assert.equal(await page.locator("header nav").isVisible(), false);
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

  test("the language, the color and the scheme are three buttons alike in the top bar, on a phone too, and not in the user menu", async () => {
    for (const [look, width] of [[desktop, 0], [phone, 390], [phone, 360], [phone, 320]] as const) {
      const { page, problems, close } = await open("forms", look);
      if (width) await page.setViewportSize({ width, height: 844 });
      const header = page.locator("header");
      const buttons = [header.getByRole("button", { name: /^(Switch to 中文|切换到English)$/ }), header.getByRole("button", { name: /^(Theme color: The console's own \(default\)|主题色: 服务自带（默认）)$/ }), header.getByRole("button", { name: /^(Use the Dark scheme|使用浅色配色)$/ })];
      const [a, b, c] = (await Promise.all(buttons.map((x) => x.boundingBox()))).map((box) => box!);
      assert.deepEqual([[b.y, b.width, b.height], [c.y, c.width, c.height]], [[a.y, a.width, a.height], [a.y, a.width, a.height]]);
      assert.equal(b.x - a.x, c.x - b.x);
      assert.ok(b.x >= a.x + a.width && b.x - a.x - a.width <= 4);
      assert.ok(await header.getByText("console", { exact: true }).isVisible() || !width || width < 352, "the console's name stands there on a phone");
      // One row: everything in the bar is inside it, and on the page.
      const bar = await header.evaluate((e) => ({ height: e.getBoundingClientRect().height, over: e.scrollWidth - e.clientWidth, out: [...e.querySelectorAll("button, a")].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.bottom > e.getBoundingClientRect().bottom); }).length }));
      assert.deepEqual(bar, { height: 56, over: 0, out: 0 });
      await header.getByRole("button", { name: /Ada Example/ }).or(header.locator("[aria-haspopup=menu]").last()).last().click();
      await page.getByRole("menu").waitFor();
      assert.equal(await page.getByRole("menu").getByRole("menuitemradio", { name: /./ }).count(), 0);
      await page.keyboard.press("Escape");
      assert.deepEqual(problems, []);
      await close();
    }
  });

  test("the language changes from the top bar by the keyboard, at once and for good", async () => {
    const { page, problems, close } = await open("forms", desktop);
    const button = page.locator("header").getByRole("button", { name: "Switch to 中文" });
    await button.focus();
    await page.getByText("Switch to 中文").waitFor();
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: "表单和对话框" }).waitFor();
    assert.equal(await page.getByRole("menu").count(), 0);
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "切换到English");
    assert.deepEqual(await audit(page), []);
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: "Forms and dialogs" }).waitFor();
    await button.click();
    await page.getByRole("heading", { level: 1, name: "表单和对话框" }).waitFor();
    await page.reload();
    await page.getByRole("heading", { level: 1, name: "表单和对话框" }).waitFor();
    assert.deepEqual(problems, []);
    await close();
  });

  test("the theme color changes from the top bar by the keyboard, one's own too, and stays", async () => {
    const { page, problems, close } = await open("forms", desktop);
    const accent = () => page.evaluate(() => [document.documentElement.dataset.accent ?? "", document.documentElement.style.getPropertyValue("--accent-custom")]);
    await page.locator("header").getByRole("button", { name: "Theme color: The console's own (default)" }).focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await menu.waitFor();
    assert.equal(await menu.getByRole("menuitemradio").count(), 10);
    assert.deepEqual(await audit(page), []);
    const on = (name: string) => page.waitForFunction((n) => document.activeElement?.getAttribute("aria-label") === n, name);
    await on("The console's own (default)");
    await page.keyboard.press("ArrowDown");
    await on("Blue");
    await page.keyboard.press("ArrowDown");
    await on("Butter");
    await page.keyboard.press("ArrowDown");
    await on("Violet");
    await page.keyboard.press("Enter");
    await menu.waitFor({ state: "hidden" });
    await on("Theme color: Violet");
    assert.equal((await accent())[0], "violet");
    await page.keyboard.press("Enter");
    await menu.waitFor();
    await menu.locator("input[type=color]").fill("#7c3aed");
    assert.deepEqual(await accent(), ["custom", "#7c3aed"]);
    assert.ok(await menu.isVisible());
    await page.keyboard.press("Escape");
    await page.reload();
    await page.getByRole("button", { name: "Theme color: Custom color…" }).waitFor();
    assert.deepEqual(await accent(), ["custom", "#7c3aed"]);
    assert.deepEqual(await audit(page), []);
    assert.deepEqual(problems, []);
    await close();
  });

  test("the page before the console offers the language and the scheme, by the keyboard, and keeps them", async () => {
    const { page, close } = await open("sign-in", desktop);
    await page.getByRole("button", { name: "Switch to 中文" }).press("Enter");
    await page.waitForFunction(() => document.documentElement.lang === "zh-CN");
    await page.getByRole("button", { name: "使用深色配色" }).click();
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
    await page.getByRole("button", { name: "使用浅色配色" }).click();
    await page.waitForFunction(() => document.documentElement.classList.contains("light"));
    await page.getByRole("button", { name: "使用深色配色" }).press("Space");
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
    assert.equal(await page.getByRole("menu").count(), 0);
    assert.equal(await page.getByRole("button", { name: /^主题色/ }).count(), 0);
    assert.deepEqual(await audit(page), []);
    await page.reload();
    await page.locator("h1").waitFor();
    assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, document.documentElement.className]), ["zh-CN", "dark"]);
    await close();
  });

  test("on the way back from ward the console looks as its login page did, from the first", async () => {
    const context = await browser.newContext({ locale: "en-US", colorScheme: "light" });
    // Only when it is the answer to what this tab asked: an address alone changes nothing.
    for (const [asked, look] of [["", ["en", ""]], ["other", ["en", ""]], ["s", ["zh-CN", "dark"]]] as const) {
      const page = await context.newPage();
      if (asked) await page.addInitScript((state) => sessionStorage.setItem("console.look-asked", JSON.stringify({ state })), asked);
      await page.goto(`${site.url}?code=c&state=s&ui_locales=zh-CN&ui_theme=dark#/sign-in`);
      await page.locator("h1").waitFor();
      assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, document.documentElement.className]), look);
    }
    await context.close();
  });

  test("a color of one's own takes the place of the blue, and leaves the page white", async () => {
    const { page, close } = await open("base", desktop);
    const look = () => page.evaluate(() => ["body", "[data-slot=sidebar-inner]", "main [data-slot=button]"].map((s) => getComputedStyle(document.querySelector(s)!).backgroundColor));
    const before = await look();
    await page.getByRole("main").getByRole("radio", { name: "Violet" }).click();
    await page.waitForFunction(() => document.documentElement.dataset.accent === "violet");
    await page.waitForFunction((was) => getComputedStyle(document.querySelector("main [data-slot=button]")!).backgroundColor !== was, before[2]);
    const after = await look();
    assert.deepEqual(after.slice(0, 2), before.slice(0, 2));
    assert.deepEqual(await audit(page), []);
    await close();
  });
});

// What moves does so by transform and opacity, and briefly.
describe("motion", () => {
  const play = async (reducedMotion: "reduce" | "no-preference", act: (page: Page) => Promise<void>) => {
    const context = await browser.newContext({ locale: "en-US", viewport: { width: 1440, height: 900 }, reducedMotion });
    const page = await context.newPage();
    await page.goto(`${site.url}#/lists`);
    await page.locator("table").first().waitFor();
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const seen = new Map<Animation, { name: string; ms: number; moves: string[] }>();
      Object.assign(window, { seen });
      const look = () => {
        for (const a of document.getAnimations()) {
          const effect = a.effect as KeyframeEffect;
          const { duration, iterations } = effect.getTiming();
          if (iterations === Infinity) continue;
          const moves = effect.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !["offset", "computedOffset", "easing", "composite"].includes(k));
          seen.set(a, { name: (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? "", ms: Number(duration), moves: [...new Set(moves)] });
        }
        requestAnimationFrame(look);
      };
      look();
    });
    await act(page);
    await page.waitForTimeout(400);
    const seen = await page.evaluate(() => [...(window as unknown as { seen: Map<unknown, { name: string; ms: number; moves: string[] }> }).seen.values()]);
    await context.close();
    return seen;
  };
  const still = /color|shadow|outline|fill|stroke|filter|blur|text-?decoration|^--|visibility|display|overlay|isolation/i;
  const acts: Record<string, (page: Page) => Promise<void>> = {
    "a page": (page) => page.getByRole("link", { name: "Forms and dialogs" }).first().click(),
    "a dialog": async (page) => { await page.getByRole("button", { name: "Add item" }).click(); await page.getByRole("dialog").waitFor(); await page.waitForTimeout(250); await page.keyboard.press("Escape"); },
    "a menu": async (page) => { await page.getByRole("button", { name: /Ada Example/ }).first().click(); await page.getByRole("menu").waitFor(); await page.waitForTimeout(250); await page.keyboard.press("Escape"); },
    "the sidebar": (page) => page.locator("[data-slot=sidebar-trigger]").click(),
    "a list that comes and one that is left": async (page) => { await page.getByRole("link", { name: "States" }).first().click(); await page.waitForTimeout(300); await page.getByRole("link", { name: "Lists" }).first().click(); },
    "the scheme": (page) => page.getByRole("button", { name: "Use the Dark scheme" }).click(),
    "the language": (page) => page.getByRole("button", { name: "Switch to 中文" }).click(),
  };
  for (const [name, act] of Object.entries(acts)) {
    test(`${name} moves only by transform and opacity, for 200 ms at most, and not at all when asked`, async () => {
      const animations = await play("no-preference", act);
      if (name === "the scheme" || name === "the language") {
        assert.ok(animations.some(({ name }) => name.startsWith("-ua-view-transition-fade")));
      }
      for (const { name, ms, moves } of animations) {
        assert.ok(ms <= 200, `${name} takes ${ms} ms`);
        for (const m of moves) assert.ok(["transform", "opacity", "translate", "scale", "rotate"].includes(m) || still.test(m) || /view-transition|^-ua/.test(name), `${name} moves ${m}`);
      }
      for (const { name, ms } of await play("reduce", act)) assert.ok(ms <= 1, `${name} takes ${ms} ms though asked not to`);
    });
  }
});

describe("consoles that share a look", () => {
  const at = (name: string, path = "", domain = "look.test") => `${site.url.replace("127.0.0.1", `${name}.look.test`)}?look_domain=${domain}#/${path}`;
  const pickIn = async (page: Page, language: string, scheme: string) => {
    await page.getByRole("button", { name: language }).click();
    await page.getByRole("button", { name: scheme }).click();
  };
  const looks = (page: Page) => page.evaluate(() => `${document.documentElement.lang} ${document.documentElement.className}`.trim());
  const becomes = (page: Page, look: string) => page.waitForFunction((l) => `${document.documentElement.lang} ${document.documentElement.className}`.trim() === l, look);
  // What each frame of a page showed: the color of the page, and its words.
  const frames = () => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    const look = () => {
      if (document.body) seen.add(`${getComputedStyle(document.body).backgroundColor} ${document.querySelector("h1")?.textContent ?? ""}`);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  };
  const shown = (page: Page) => page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);

  test("the next console opens in what was picked in the first, without a frame of another look", async () => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ viewport, locale: "en-US", colorScheme: "light", reducedMotion: "reduce" });
      const a = await context.newPage();
      await a.goto(at("a", "sign-in"));
      await pickIn(a, "Switch to 中文", "使用深色配色");
      await becomes(a, "zh-CN dark");
      const b = await context.newPage();
      await b.addInitScript(frames);
      // A slow line, on which the browser would have time to paint the empty page.
      await b.route(/\.js$/, async (route) => { await new Promise((done) => setTimeout(done, 150)); await route.continue(); });
      await b.goto(at("b", "forms"));
      await b.getByRole("heading", { level: 1, name: "表单和对话框" }).waitFor();
      await b.waitForTimeout(300);
      assert.equal(await looks(b), "zh-CN dark");
      const seen = await shown(b);
      assert.equal(new Set(seen.map((s) => s.slice(0, s.indexOf(")")))).size, 1, seen.join("\n"));
      assert.deepEqual(seen.map((s) => s.slice(s.indexOf(")") + 2)).filter((s) => /[a-z]/i.test(s)), []);
      await context.close();
    }
  });

  test("a console that was open follows when it is looked at again, and keeps what was typed", async () => {
    const context = await browser.newContext({ locale: "en-US", colorScheme: "light", reducedMotion: "reduce" });
    const [a, b] = [await context.newPage(), await context.newPage()];
    await Promise.all([a.goto(at("a", "sign-in")), b.goto(at("b", "forms"))]);
    await b.getByRole("button", { name: "Add item" }).click();
    await b.getByRole("dialog").getByLabel("Name").fill("willow");
    await a.waitForTimeout(200);
    await pickIn(a, "Switch to 中文", "使用深色配色");
    assert.equal(await looks(b), "en");
    await b.evaluate(() => window.dispatchEvent(new Event("focus")));
    await becomes(b, "zh-CN dark");
    const dialog = b.getByRole("dialog", { name: "添加条目" });
    assert.equal(await dialog.getByLabel("名称").inputValue(), "willow");
    assert.deepEqual(await audit(b), []);
    // The color as well, whose button only the console has.
    await a.goto(at("a", "forms"));
    await a.getByRole("button", { name: /^主题色/ }).click();
    await a.getByRole("menuitemradio", { name: "紫罗兰" }).click();
    await b.evaluate(() => window.dispatchEvent(new Event("focus")));
    await b.waitForFunction(() => document.documentElement.dataset.accent === "violet");
    assert.equal(await dialog.getByLabel("名称").inputValue(), "willow");
    await a.goto(at("a", "sign-in"));
    // And back.
    await b.keyboard.press("Escape");
    await b.goto(at("b", "sign-in"));
    await pickIn(b, "切换到English", "Use the Light scheme");
    await a.evaluate(() => window.dispatchEvent(new Event("focus")));
    await becomes(a, "en light");
    await context.close();
  });

  test("a console without a look_domain, or with another's, keeps its own", async () => {
    for (const domain of ["", "example.com"]) {
      const context = await browser.newContext({ locale: "en-US", colorScheme: "light", reducedMotion: "reduce" });
      const a = await context.newPage();
      await a.goto(at("a", "sign-in", domain));
      await a.waitForTimeout(200);
      await pickIn(a, "Switch to 中文", "使用深色配色");
      await becomes(a, "zh-CN dark");
      assert.deepEqual(await context.cookies(), []);
      await a.reload();
      await becomes(a, "zh-CN dark");
      const b = await context.newPage();
      await b.goto(at("b", "forms", domain));
      await b.locator("h1").first().waitFor();
      assert.equal(await looks(b), "en");
      await context.close();
    }
  });
});

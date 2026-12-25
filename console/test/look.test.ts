import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { askLook, keepAccent, keepLanguage, keepScheme, lookParams, onLook, openLook, pickedAccent, pickedLanguage, pickedScheme, shareLook } from "../src/lib/look.ts";

// A browser: its cookies, which every host of the domain shares, the storage
// of the host the page is at, and the tab's.
let cookies: Map<string, string>;
let written: string[];
let stores: Map<string, Map<string, string>>;
let tab: Map<string, string>;
let host = "";
let look: () => void;
let warned: string[];

const store = (of: () => Map<string, string>) => ({ getItem: (k: string) => of().get(k) ?? null, setItem: (k: string, v: string) => void of().set(k, v), removeItem: (k: string) => void of().delete(k) });
const own = () => stores.get(host) ?? stores.set(host, new Map()).get(host)!;
const jar = {
  get: () => [...cookies].map(([k, v]) => `${k}=${v}`).join("; "),
  set: (line: string) => {
    written.push(line);
    const [name, value] = line.split(";")[0].split("=");
    cookies.set(name, value);
  },
};
const page = Object.defineProperty({ visibilityState: "visible", addEventListener: () => {} }, "cookie", { configurable: true, ...jar });
Object.assign(globalThis, { localStorage: store(own), sessionStorage: store(() => tab), document: page });
console.warn = (line: string) => void warned.push(line);

// open loads the page of a console anew.
function open(name = "x", search = "", protocol = "https:") {
  host = `${name}.example.com`;
  Object.assign(globalThis, { window: { location: { search, hostname: host, protocol }, addEventListener: (event: string, f: () => void) => event === "focus" && (look = f) } });
  openLook("");
  openLook(name);
}
const picked = () => [pickedLanguage(), pickedScheme()];

beforeEach(() => {
  cookies = new Map();
  written = [];
  stores = new Map();
  tab = new Map();
  warned = [];
  page.visibilityState = "visible";
});

test("while nothing is picked, ward is only asked to answer in kind", () => {
  open();
  assert.deepEqual(picked(), [null, null]);
  assert.deepEqual(lookParams(), { ui_theme: "" });
  shareLook("example.com");
  assert.deepEqual([own().has("x.lang"), own().has("x.scheme"), written], [false, false, []], "what the browser asks for is not kept as a pick");
});

test("without a look_domain each console has its own, and no cookie", () => {
  open();
  shareLook();
  keepLanguage("zh");
  keepScheme("dark");
  assert.deepEqual(lookParams(), { ui_theme: "dark", ui_locales: "zh-CN" });
  open("y");
  shareLook("");
  assert.deepEqual(lookParams(), { ui_theme: "" });
  open();
  assert.deepEqual(picked(), ["zh", "dark"]);
  assert.deepEqual(written, []);
});

test("a console that shares no look leaves others' cookies alone, from its second visit before it draws", () => {
  cookies.set("luminyra_theme", "dark");
  open();
  shareLook();
  assert.deepEqual(picked(), [null, null]);
  open();
  assert.deepEqual(picked(), [null, null]);
});

test("a pick in one console is the pick in the next, before it has read its config.json", () => {
  open();
  shareLook("example.com");
  keepLanguage("zh");
  keepScheme("dark");
  assert.ok(written.includes("luminyra_language=zh-CN; Domain=example.com; Path=/; Max-Age=31536000; SameSite=Lax; Secure"), written.join("\n"));
  open("y");
  assert.deepEqual(picked(), ["zh", "dark"]);
  shareLook("example.com");
  assert.deepEqual(picked(), ["zh", "dark"]);
});

test("over plain http the cookies are not Secure, as the browser would refuse them", () => {
  open("x", "", "http:");
  shareLook("example.com");
  keepScheme("dark");
  assert.equal(written.at(-1), "luminyra_theme=dark; Domain=example.com; Path=/; Max-Age=31536000; SameSite=Lax");
});

test("what a console kept from before is shared if nothing is, and gives way otherwise", () => {
  stores.set("x.example.com", new Map([["x.lang", "zh"], ["x.scheme", "dark"]]));
  stores.set("y.example.com", new Map([["y.lang", "en"], ["y.scheme", "light"]]));
  open();
  shareLook("example.com");
  assert.deepEqual(picked(), ["zh", "dark"]);
  open("y");
  assert.deepEqual(picked(), ["zh", "dark"]);
  shareLook("example.com");
  open();
  shareLook("example.com");
  assert.deepEqual(picked(), ["zh", "dark"], "and does not come back");
});

test("without its cookies a browser goes on with the last look", () => {
  cookies.set("luminyra_theme", "dark");
  open();
  shareLook("example.com");
  cookies.clear();
  open();
  shareLook("example.com");
  assert.equal(pickedScheme(), "dark");
  assert.equal(cookies.get("luminyra_theme"), "dark");
});

test("a page that is looked at again follows, and one in the background does not", () => {
  open();
  shareLook("example.com");
  let told = 0;
  const stop = onLook(() => told++);
  cookies.set("luminyra_theme", "dark");
  page.visibilityState = "hidden";
  look();
  assert.equal(told, 0);
  page.visibilityState = "visible";
  look();
  assert.deepEqual([told, pickedScheme(), own().get("x.scheme")], [1, "dark", "dark"]);
  stop();
  look();
  assert.equal(told, 1);
});

test("a cookie counts only for what a console has", () => {
  own().clear();
  for (const value of ["sepia", "", 'dark"><script>', "Dark", "dark%20", "light dark"]) {
    cookies.set("luminyra_theme", value);
    cookies.set("luminyra_language", value);
    open();
    shareLook("example.com");
    assert.deepEqual(picked(), [null, null], value);
  }
  assert.deepEqual(written, []);
  Object.defineProperty(page, "cookie", { configurable: true, value: "x; =; luminyra_theme=sepia; luminyra_theme=dark; luminyra_theme=light; notluminyra_language=en" });
  open();
  assert.deepEqual(picked(), [null, "dark"], "the first of a name that is known");
  Object.defineProperty(page, "cookie", { configurable: true, ...jar });
});

const unpicked = { accent: "own", custom: "#6366f1" };

test("the theme color goes along, one's own too, and stays the console's own until one is picked", () => {
  open();
  shareLook("example.com");
  assert.deepEqual([pickedAccent(), written], [unpicked, []]);
  keepAccent("violet");
  assert.equal(written.at(-1), "luminyra_accent=violet; Domain=example.com; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
  open("y");
  assert.equal(pickedAccent().accent, "violet");
  shareLook("example.com");
  keepAccent("custom", "#12ab9f");
  assert.equal(cookies.get("luminyra_accent"), "custom-12ab9f");
  open();
  assert.deepEqual(pickedAccent(), { accent: "custom", custom: "#12ab9f" });
  shareLook("example.com");
  keepAccent("blue");
  open("y");
  shareLook("example.com");
  assert.deepEqual(pickedAccent(), { accent: "blue", custom: "#12ab9f" }, "blue is a pick as well, and one's own color is kept for the next time");
  assert.deepEqual(lookParams(), { ui_theme: "" }, "ward is not told");
});

test("the blue that consoles wrote down for whoever had picked none does not stand in the way of a pick", () => {
  stores.set("x.example.com", new Map([["x.theme-color", "blue"], ["x.accent.custom", "#6366f1"]]));
  stores.set("y.example.com", new Map([["y.theme-color", "custom"], ["y.accent.custom", "#12ab9f"]]));
  open();
  shareLook("example.com");
  assert.equal(cookies.has("luminyra_accent"), false);
  open("y");
  shareLook("example.com");
  open();
  assert.deepEqual(pickedAccent(), { accent: "custom", custom: "#12ab9f" });
});

test("a blue picked since every console has a color of its own is kept, without a look_domain too", () => {
  open();
  shareLook();
  keepAccent("blue");
  open();
  assert.equal(pickedAccent().accent, "blue");
  keepAccent("own");
  open();
  assert.equal(pickedAccent().accent, "own");
});

test("nothing but a known color or six digits of one reaches the page from a cookie", () => {
  for (const value of ["mauve", "custom", "custom-", "custom-12ab9", "custom-12ab9f0", "custom-zzzzzz", "custom-#12ab9f", "custom-red", "custom-12ab9f)", "#12ab9f", "url(//x)", "constructor"]) {
    cookies.set("luminyra_accent", value);
    open();
    shareLook("example.com");
    assert.deepEqual(pickedAccent(), unpicked, value);
  }
});

test("a look_domain that is not above the console shares nothing", () => {
  for (const domain of ["example.org", "com", "ample.com", "y.example.com", ".example.com", "example.com; Secure", "example.com/", "*.example.com", "https://example.com"]) {
    open();
    shareLook(domain);
    keepScheme("dark");
    assert.deepEqual([written, pickedScheme()], [[], "dark"], domain);
  }
  assert.equal(warned.length, 9);
  open();
  shareLook("Example.COM");
  assert.equal(cookies.get("luminyra_theme"), "dark");
});

// back is the page ward sends the browser to, after it was asked with state s.
const back = (search: string, name = "x") => {
  open(name);
  askLook("s");
  open(name, search);
};

test("what was picked at ward comes back with the sign-in, also one that failed", () => {
  for (const [result, language, scheme] of [["code=c", "zh", "dark"], ["error=access_denied", "en", "system"]]) {
    back(`?${result}&state=s&ui_locales=${language === "zh" ? "zh-CN" : "en"}&ui_theme=${scheme}`);
    assert.deepEqual(picked(), [language, scheme]);
  }
});

test("an answer to no request of this tab's, or that names no look there is, changes nothing", () => {
  open();
  keepScheme("light");
  for (const search of ["?ui_locales=zh-CN&ui_theme=dark", "?code=c&ui_theme=dark", "?code=c&state=other&ui_theme=dark&ui_locales=zh-CN", "?code=c&state=s&ui_theme=sepia&ui_locales=fr", "?code=c&state=s&ui_theme=&ui_locales=", '?code=c&state=s&ui_theme="><script>']) {
    back(search);
    assert.deepEqual(picked(), [null, "light"], search);
  }
  tab.clear();
  open("x", "?code=c&state=s&ui_theme=dark");
  assert.equal(pickedScheme(), "light");
  tab.set("x.look-asked", "{");
  open("x", "?code=c&state=s&ui_theme=dark");
  assert.equal(pickedScheme(), "light");
});

test("an answer counts once", () => {
  back("?code=c&state=s&ui_theme=dark");
  keepScheme("light");
  open("x", "?code=c&state=s&ui_theme=dark");
  assert.equal(pickedScheme(), "light");
});

test("a pick at a ward that shares no look is shared from here", () => {
  open();
  shareLook("example.com");
  back("?code=c&state=s&ui_theme=dark");
  assert.deepEqual([pickedScheme(), cookies.get("luminyra_theme")], ["dark", "dark"]);
});

test("a pick made elsewhere during a sign-in is not undone by its answer", () => {
  open();
  shareLook("example.com");
  keepScheme("light");
  askLook("s");
  cookies.set("luminyra_theme", "dark");
  open("x", "?code=c&state=s&ui_theme=light");
  assert.equal(pickedScheme(), "dark", "ward says again what it was asked with");
  askLook("t");
  cookies.set("luminyra_theme", "system");
  open("x", "?code=c&state=t&ui_theme=light");
  assert.equal(pickedScheme(), "system");
});

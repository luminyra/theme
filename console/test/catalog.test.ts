import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { type Catalog, merge } from "../src/lib/catalog.ts";

const read = (lng: string): Catalog => JSON.parse(readFileSync(new URL(`../src/locales/${lng}.json`, import.meta.url), "utf8"));

function flat(c: Catalog, under = ""): Map<string, string> {
  return new Map(Object.entries(c).flatMap(([k, v]) => (typeof v === "string" ? [[under + k, v] as const] : [...flat(v, `${under}${k}.`)])));
}

test("a console's strings go over the shared ones, key by key", () => {
  const shared = { nav: { signOut: "Sign out", menu: "Menu" }, common: { save: "Save" } };
  assert.deepEqual(merge(shared, { nav: { signOut: "Leave", pages: { home: "Home" } }, own: { a: "A" } }), {
    nav: { signOut: "Leave", menu: "Menu", pages: { home: "Home" } },
    common: { save: "Save" },
    own: { a: "A" },
  });
  assert.equal(shared.nav.signOut, "Sign out");
});

test("both languages have the same strings with the same values to fill in", () => {
  const en = flat(read("en"));
  const zh = flat(read("zh"));
  assert.deepEqual([...zh.keys()].sort(), [...en.keys()].sort());
  const fills = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
  for (const [k, v] of en) {
    assert.notEqual(v, "", k);
    assert.deepEqual(fills(zh.get(k)!), fills(v), k);
  }
});

test("what is counted in English has a form for one", () => {
  const en = flat(read("en"));
  for (const [k, v] of en) {
    if (/_(one|other)$/.test(k)) assert.ok(en.has(k.replace(/_\w+$/, "_one")) && en.has(k.replace(/_\w+$/, "_other")), k);
    else assert.doesNotMatch(v, /\{\{count\}\}/, k);
  }
  assert.equal(en.get("charts.before_one"), "vs the day before");
});

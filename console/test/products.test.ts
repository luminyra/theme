import assert from "node:assert/strict";
import { test } from "node:test";

import { ownAccent, productNames, products, readConsoles } from "../src/lib/products.ts";

test("no two consoles have the same color, and one that is not listed is blue", () => {
  assert.equal(new Set(productNames.map((name) => products[name].accent)).size, productNames.length);
  assert.deepEqual(["weir", "console", "toString"].map(ownAccent), ["teal", "blue", "blue"]);
});

test("the consoles of config.json are listed in one order, known ones at web addresses alone", () => {
  const base = "https://ward.example.com/console/";
  const read = readConsoles({ till: "https://till.example.com", ward: "/", weir: "javascript:alert(1)", quay: "", mast: 7, coffer: "https://", bell: "../bell/", other: "https://other.example.com" }, base);
  assert.deepEqual(read, [
    { name: "ward", href: "https://ward.example.com/" },
    { name: "bell", href: "https://ward.example.com/bell/" },
    { name: "till", href: "https://till.example.com/" },
  ]);
  for (const none of [undefined, null, "https://ward.example.com", [], {}]) assert.deepEqual(readConsoles(none, base), []);
});

import assert from "node:assert/strict";
import { test } from "node:test";

import { ownAccent, products } from "../src/lib/products.ts";

test("no two consoles have the same color, and one that is not listed is blue", () => {
  const accents = Object.values(products).map((p) => p.accent);
  assert.equal(new Set(accents).size, accents.length);
  assert.deepEqual(["weir", "console", "toString"].map(ownAccent), ["teal", "blue", "blue"]);
});

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { readRecent, remember } from "../src/lib/recent.ts";

const kept = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) } });

beforeEach(() => kept.clear());

test("the places opened last come first, once each, five at most", () => {
  for (const n of [1, 2, 3, 4, 5, 6, 3]) remember("x", { title: `Page ${n}`, path: `/p/${n}` });
  assert.deepEqual(readRecent("x").map((p) => p.path), ["/p/3", "/p/6", "/p/5", "/p/4", "/p/2"]);
  assert.deepEqual(readRecent("y"), []);
});

test("one page searched differently is two places", () => {
  remember("x", { title: "A", path: "/keys", search: { member: "a" } });
  remember("x", { title: "B", path: "/keys", search: { member: "b" } });
  assert.equal(readRecent("x").length, 2);
});

test("what cannot be read is as nothing", () => {
  kept.set("x.recent", "{");
  assert.deepEqual(readRecent("x"), []);
  kept.set("x.recent", JSON.stringify([null, { id: "old" }, { title: "A", path: "/a" }]));
  assert.deepEqual(readRecent("x"), [{ title: "A", path: "/a" }]);
});

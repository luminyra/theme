import assert from "node:assert/strict";
import { test } from "node:test";

import { readPart } from "../src/lib/pages.ts";

// list is an API whose pages are given, the token of each being its place.
const list = (pages: number[][]) => {
  const asked: string[] = [];
  return { asked, read: async (token: string) => (asked.push(token), { items: pages[Number(token)] ?? [], next: Number(token) + 1 < pages.length ? String(Number(token) + 1) : undefined }) };
};

test("empty pages are passed over while more follow", async () => {
  const { asked, read } = list([[], [], [1], [2]]);
  assert.deepEqual(await readPart(read, "0"), { items: [1], next: "3" });
  assert.deepEqual(asked, ["0", "1", "2"]);
  assert.deepEqual(await readPart(list([[], []]).read, "0"), { items: [], next: undefined });
});

test("but not without end", async () => {
  const { asked, read } = list(Array.from({ length: 50 }, () => []));
  assert.deepEqual(await readPart(read, "0"), { items: [], next: "10" });
  assert.equal(asked.length, 10);
});

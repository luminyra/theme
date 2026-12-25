import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { QueryClient } from "@tanstack/react-query";

import { appProfilesQuery, iconSet, profileURLs } from "../src/lib/apps.ts";

const id = (n: number) => `01a2a202-0000-7000-8000-${String(n).padStart(12, "0")}`;
const real = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = real;
});

test("apps are asked about once each, fifty at a time, in one order", () => {
  assert.deepEqual(profileURLs("https://auth.example.com/", [id(2), id(1), id(2)]), [`https://auth.example.com/oauth2/apps?app_id=${id(1)}&app_id=${id(2)}`]);
  assert.deepEqual(profileURLs("https://auth.example.com", [id(1), id(2)]), profileURLs("https://auth.example.com", [id(2), id(1)]));
  const many = profileURLs("https://auth.example.com", Array.from({ length: 120 }, (_, i) => id(i)));
  assert.deepEqual(many.map((url) => new URL(url).searchParams.getAll("app_id").length), [50, 50, 20]);
});

test("only what may be an app at ward is asked about", () => {
  assert.deepEqual(profileURLs("https://auth.example.com", ["shop", "", "00000000", id(1).toUpperCase().replace("8000", "ABCD")]), []);
  assert.equal(appProfilesQuery("https://auth.example.com", ["shop"]).enabled, false);
  assert.equal(appProfilesQuery(undefined, [id(1)]).enabled, false);
});

test("an icon of ward's comes in three sizes, and any other image in its own", () => {
  assert.equal(iconSet("https://auth.example.com/oauth2/apps/a/icon/d/128.png"), "https://auth.example.com/oauth2/apps/a/icon/d/64.png 64w, https://auth.example.com/oauth2/apps/a/icon/d/128.png 128w, https://auth.example.com/oauth2/apps/a/icon/d/256.png 256w");
  assert.equal(iconSet("data:image/png;base64,AAAA"), undefined);
  assert.equal(iconSet("https://example.com/128.png"), undefined);
});

test("profiles are kept by ID, from every request", async () => {
  globalThis.fetch = async (url) => Response.json({ apps: new URL(String(url)).searchParams.getAll("app_id").filter((x) => x !== id(3)).map((app_id) => ({ app_id, name: `App ${app_id}`, icon_url: "" })) });
  const got = await new QueryClient().fetchQuery(appProfilesQuery("https://auth.example.com", Array.from({ length: 60 }, (_, i) => id(i))));
  assert.equal(got.size, 59);
  assert.equal(got.get(id(59))?.name, `App ${id(59)}`);
  assert.equal(got.has(id(3)), false);
});

test("a ward that refuses fails the query alone", async () => {
  globalThis.fetch = async () => new Response("", { status: 401 });
  await assert.rejects(new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(appProfilesQuery("https://auth.example.com", [id(1)])), (e: Error) => !("status" in e));
});

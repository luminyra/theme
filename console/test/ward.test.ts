import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { beforeEach, test } from "node:test";

import i18next from "i18next";

import { SignInError } from "../src/lib/sign-in-error.ts";
import { setPageText } from "../src/lib/text.ts";
import { createWard, SessionOver } from "../src/lib/ward.ts";
import en from "../src/locales/en.json" with { type: "json" };
import zh from "../src/locales/zh.json" with { type: "json" };

await i18next.init({ lng: "en", resources: { en: { translation: en }, zh: { translation: zh } } });
setPageText(i18next);

// A tab: its storage, its address and a ward that answers it.
const issuer = "https://ward.example.com";
const provider = { issuer, client_id: "app-1" };
const kept = new Map<string, string>();
let address: URL;
let went: string;
let asked: URLSearchParams[];
let answer: (body: URLSearchParams) => { status?: number; json: unknown };

const jwt = (claims: object) => ["{}", JSON.stringify(claims), "sig"].map((s) => Buffer.from(s).toString("base64url")).join(".");
const now = () => Math.floor(Date.now() / 1000);

const location = {
  get href() { return address.href; },
  get origin() { return address.origin; },
  get pathname() { return address.pathname; },
  get search() { return address.search; },
  get hash() { return address.hash; },
  replace: (url: string) => { went = url; },
};
Object.assign(globalThis, {
  sessionStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) },
  window: { location, history: { replaceState: (_s: unknown, _t: string, url: string) => { address = new URL(url, address); } } },
  fetch: async (url: string, init?: { body?: URLSearchParams }) => {
    if (url.includes(".well-known")) return Response.json({ issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`, end_session_endpoint: `${issuer}/logout`, code_challenge_methods_supported: ["S256"] });
    asked.push(init!.body!);
    const { status = 200, json } = answer(init!.body!);
    return Response.json(json, { status });
  },
});

const make = () => createWard({ pending: "x.oidc", session: "x.session" });

// session is a tab signed in with tokens good for some seconds.
function session(expiresIn: number) {
  kept.set("x.session", JSON.stringify({ access_token: "old", refresh_token: "r1", id_token: "id", expires_at: Date.now() + expiresIn * 1000, ...provider }));
}

beforeEach(() => {
  kept.clear();
  address = new URL("https://console.example.com/x/#/users");
  went = "";
  asked = [];
  answer = () => ({ json: { access_token: "new", refresh_token: "r2", token_type: "Bearer", expires_in: 900 } });
});

test("a sign-in goes to ward and comes back to the page it left", async () => {
  const ward = make();
  await ward.signIn(provider);
  const to = new URL(went);
  assert.equal(to.origin + to.pathname, `${issuer}/authorize`);
  const state = to.searchParams.get("state")!;
  const nonce = to.searchParams.get("nonce")!;
  answer = () => ({ json: { access_token: "a", refresh_token: "r", expires_in: 900, id_token: jwt({ iss: issuer, aud: "app-1", nonce, exp: now() + 60 }) } });
  await ward.finish({ code: "c", state });
  assert.equal(createHash("sha256").update(asked[0].get("code_verifier")!).digest("base64url"), to.searchParams.get("code_challenge"));
  assert.equal(address.href, "https://console.example.com/x/#/users");
  assert.equal(ward.signedIn(), true);
  assert.deepEqual(ward.provider(), provider);
  assert.equal(await ward.bearer(), "a");
  assert.equal(kept.has("x.oidc"), false);
});

test("a callback this tab did not start, or an ID token of another sign-in, signs no one in", async () => {
  const ward = make();
  await assert.rejects(ward.finish({ code: "c", state: "s" }), /not started in this tab/);
  await ward.signIn(provider);
  await assert.rejects(ward.finish({ code: "c", state: "other" }), /not started in this tab/);
  assert.equal(asked.length, 0);
  await ward.signIn(provider);
  const state = new URL(went).searchParams.get("state")!;
  answer = () => ({ json: { access_token: "a", expires_in: 900, id_token: jwt({ iss: issuer, aud: "app-1", nonce: "another", exp: now() + 60 }) } });
  await assert.rejects(ward.finish({ code: "c", state }));
  assert.equal(ward.signedIn(), false);
});

test("requests at once share one refresh, as ward rotates the refresh token", async () => {
  session(5);
  const ward = make();
  assert.deepEqual(await Promise.all([ward.bearer(), ward.bearer(), ward.bearer()]), ["new", "new", "new"]);
  assert.equal(asked.length, 1);
  assert.equal(asked[0].get("refresh_token"), "r1");
  assert.equal(JSON.parse(kept.get("x.session")!).refresh_token, "r2");
});

test("while ward is out of reach, a token still good is used on", async () => {
  session(30);
  answer = () => ({ status: 503, json: {} });
  assert.equal(await make().bearer(), "old");
  session(-1);
  await assert.rejects(make().bearer(), /503/);
});

test("a refresh token ward no longer takes ends the session", async () => {
  session(30);
  answer = () => ({ status: 400, json: { error: "invalid_grant" } });
  await assert.rejects(make().bearer(), SessionOver);
});

test("a refresh that ends after signing out keeps nothing", async () => {
  session(5);
  const ward = make();
  const waiting = ward.bearer();
  ward.forget();
  await waiting;
  assert.equal(ward.signedIn(), false);
});

test("consoles at one origin keep their sessions apart", () => {
  session(900);
  assert.equal(createWard({ pending: "y.oidc", session: "y.session" }).signedIn(), false);
});

test("a sign-in that fails says why in the language of the page", async () => {
  const ward = make();
  const why = async (cb: Parameters<typeof ward.finish>[0] | null, code = "c") => {
    await ward.signIn(provider);
    const state = new URL(went).searchParams.get("state")!;
    return ward.finish(cb ?? { code, state }).then(() => assert.fail("signed in"), (e: Error) => e);
  };
  const cancelled = async (error: string) => {
    await ward.signIn(provider);
    const state = new URL(went).searchParams.get("state")!;
    return ward.finish({ error, description: "In English.", state }).then(() => assert.fail("signed in"), (e: Error) => e);
  };
  const denied = await cancelled("access_denied");
  assert.ok(denied instanceof SignInError);
  assert.equal(denied.cause, "In English.");
  const errors = [denied, await cancelled("invalid_request"), await why({ error: "access_denied", state: "other" }), await why(null)];
  answer = () => ({ status: 400, json: { error: "invalid_grant", error_description: "In English." } });
  errors.push(await why(null));
  answer = () => ({ status: 502, json: {} });
  errors.push(await why(null));
  assert.deepEqual(errors.map((e) => (e as SignInError).code), ["access_denied", "invalid_request", "not_started", "mismatched", "invalid_grant", "unanswered"]);
  assert.match(errors[1].message, /invalid_request/);
  assert.match(errors[5].message, /502/);
  await i18next.changeLanguage("zh");
  try {
    for (const e of errors) assert.match(e.message, /^[^A-Za-z]*(ward)?[^A-Za-z]*(（invalid_request）。|（502），请稍后再试。)?[^A-Za-z]*$/, e.message);
  } finally {
    await i18next.changeLanguage("en");
  }
});

test("a callback is known by the sign-in it answers, and a token is renewed when asked", async () => {
  const [one, two] = [createWard({ pending: "one.oidc", session: "one.session" }), createWard({ pending: "two.oidc", session: "two.session" })];
  await two.signIn(provider);
  const state = new URL(went).searchParams.get("state")!;
  assert.deepEqual([one, two].map((w) => w.expects({ code: "c", state })), [false, true]);
  assert.equal(two.expects({ code: "c", state: "other" }), false);
  session(600);
  const ward = make();
  assert.deepEqual(ward.claims(), {});
  await ward.renewed();
  assert.equal(await ward.bearer(), "new");
  answer = () => ({ status: 400, json: { error: "invalid_grant" } });
  await assert.rejects(ward.renewed(), SessionOver);
});

test("a session is made to speak for an organization, and stays as it was when ward refuses", async () => {
  session(5);
  const ward = make();
  // A refresh is under way: ward would take a second one of the same token for
  // a stolen one.
  const before = ward.bearer();
  await ward.actFor("org-1");
  await before;
  assert.deepEqual(asked.map((a) => [a.get("refresh_token"), a.get("organization")]), [["r1", null], ["r2", "org-1"]]);
  answer = () => ({ status: 400, json: { error: "invalid_request" } });
  await assert.rejects(ward.actFor("org-2"), SignInError);
  assert.equal(await ward.bearer(), "new");
  answer = () => ({ json: { access_token: "own", refresh_token: "r4", expires_in: 900 } });
  await ward.actFor("");
  assert.equal(asked.at(-1)!.get("organization"), "");
  assert.equal(await ward.bearer(), "own");
});

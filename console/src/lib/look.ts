// What someone picked of how a console looks and speaks: the language, the
// scheme and the theme color. They are kept in localStorage under the product's
// name and, where config.json names a look_domain, in cookies of that domain,
// which every console below it reads: a pick in one is then the pick in all of
// them. ward's login page shares the language and the scheme, and has no color.
//
// The first of these decides: what was just picked on the page, what is
// shared, what this console kept by itself, and what the browser asks for.
//
// Without a look_domain ward's login page still offers its two, so they
// travel with a sign-in: askLook sends what is picked here as ui_locales and
// ui_theme, and ward sends what was picked there back with the code. Whatever
// comes from outside, a cookie too, is one of the values below or is not read.

import { type Accent, defaultAccent, defaultCustom, knownAccent, readCustom } from "./accent.ts";

export const schemes = ["system", "light", "dark"] as const;
export type Scheme = (typeof schemes)[number];

// The languages of the consoles, by the tags ward knows them by.
const tags = { en: "en", zh: "zh-CN" } as const;
export type Tongue = keyof typeof tags;

// The cookies; ward names the first two the same. The third is the name of a
// theme color, or custom- and the six digits of one's own.
const languageCookie = "luminyra_language";
const schemeCookie = "luminyra_theme";
const accentCookie = "luminyra_accent";
// A year, in seconds. Browsers may keep them for less, Safari for a week since
// a script last wrote them, so each visit writes them again.
const lasting = 365 * 24 * 60 * 60;

interface Look {
  language?: Tongue;
  scheme?: Scheme;
  accent?: Accent;
  // custom is the color of one's own, which the custom accent shows.
  custom?: string;
}

let product = "";
// shared is the domain the look is shared in, "" when it is not, and null
// until config.json has said so for the first time in this browser.
let shared: string | null = null;
// fresh is what was picked before that.
let fresh: Look = {};

const languageKey = () => `${product}.lang`;
const schemeKey = () => `${product}.scheme`;
const accentKey = () => `${product}.color`;
// Where the color was kept while blue was every console's default.
const earlierAccentKey = () => `${product}.theme-color`;
const customKey = () => `${product}.accent.custom`;
const domainKey = () => `${product}.look-domain`;
const askedKey = () => `${product}.look-asked`;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Without storage a pick lasts as long as the page.
  }
}

const tongueOf = (tag: string | null | undefined) => (Object.keys(tags) as Tongue[]).find((l) => tags[l] === tag);
const schemeOf = (value: string | null | undefined) => schemes.find((s) => s === value);

// colorOf is the theme color that a cookie names. The color of one's own ends
// up in a style, so nothing but six digits of a color passes.
function colorOf(value: string): Pick<Look, "accent" | "custom"> {
  const custom = value.startsWith("custom-") ? readCustom(`#${value.slice(7)}`) : undefined;
  if (custom) return { accent: "custom", custom };
  return knownAccent(value) && value !== "custom" ? { accent: value } : {};
}

// fromCookies is what the cookies say. Any host of the domain may set one, or
// a second one of the same name: the first that says something known counts.
function fromCookies(): Look {
  let all = "";
  try {
    all = document.cookie;
  } catch {
    // No cookies in this browser, or none for this page.
  }
  const look: Look = {};
  for (const pair of all.split(";")) {
    const at = pair.indexOf("=");
    const name = pair.slice(0, at).trim();
    const value = pair.slice(at + 1).trim();
    if (name === languageCookie) look.language ??= tongueOf(value);
    if (name === schemeCookie) look.scheme ??= schemeOf(value);
    if (name === accentCookie && !look.accent) Object.assign(look, colorOf(value));
  }
  return look;
}

function fromStorage(): Look {
  const kept = read(languageKey());
  const accent = read(accentKey());
  const earlier = read(earlierAccentKey());
  return {
    language: kept ? (kept.startsWith("zh") ? "zh" : "en") : undefined,
    scheme: schemeOf(read(schemeKey())),
    // Blue was written down for whoever had picked none.
    accent: knownAccent(accent) ? accent : knownAccent(earlier) && earlier !== "blue" ? earlier : undefined,
    custom: readCustom(read(customKey())),
  };
}

// picked is the look that holds. Until it is known whether the look is shared,
// a cookie that is there says that it is.
function picked(): Look {
  const own = fromStorage();
  const cookies = shared === "" ? {} : fromCookies();
  const first = <K extends keyof Look>(key: K) => fresh[key] ?? cookies[key] ?? own[key];
  return { language: first("language"), scheme: first("scheme"), accent: first("accent"), custom: first("custom") };
}

// store keeps a look in this console.
function store({ language, scheme, accent, custom }: Look) {
  if (language) write(languageKey(), language);
  if (scheme) write(schemeKey(), scheme);
  if (accent) write(accentKey(), accent);
  if (custom) write(customKey(), custom);
}

function keep(look: Look) {
  store(look);
  if (shared === null) fresh = { ...fresh, ...look };
  if (!shared) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const color = look.accent === "custom" ? `custom-${(look.custom ?? defaultCustom).slice(1)}` : look.accent;
  for (const [name, value] of [[languageCookie, look.language && tags[look.language]], [schemeCookie, look.scheme], [accentCookie, color]]) {
    if (!value) continue;
    try {
      document.cookie = `${name}=${value}; Domain=${shared}; Path=/; Max-Age=${lasting}; SameSite=Lax${secure}`;
    } catch {
      // As without a look_domain.
    }
  }
}

const listeners = new Set<() => void>();

// onLook calls back when the look may have changed other than by a pick on
// this page, and returns how to stop.
export function onLook(changed: () => void): () => void {
  listeners.add(changed);
  return () => void listeners.delete(changed);
}

function tell() {
  for (const changed of listeners) changed();
}

// follow takes over what was picked elsewhere while this page was not looked
// at. The page stays as it is: only its words and colors change.
function follow() {
  if (!shared || document.visibilityState === "hidden") return;
  store(fromCookies());
  tell();
}

// openLook names the product whose picks these are. On the way back from ward
// it takes over what was picked on the login page, before anything is drawn,
// if the answer is to the request this tab made: see askLook.
export function openLook(name: string) {
  if (product === name) return;
  product = name;
  fresh = {};
  const known = read(domainKey());
  shared = known && within(known);
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", follow);
    window.addEventListener("focus", follow);
    window.addEventListener("pageshow", follow);
  }
  answered();
}

// answered takes over what an answer of ward's says was picked there: what
// differs from what it was asked with. Where the look has changed since, in
// another console or in ward's own cookies, that is the later pick.
function answered() {
  const q = new URLSearchParams(window.location.search);
  if (!q.has("state") || (!q.has("code") && !q.has("error"))) return;
  let asked: { state?: string } & Look;
  try {
    asked = JSON.parse(sessionStorage.getItem(askedKey()) ?? "{}");
    if (asked.state !== q.get("state")) return;
    sessionStorage.removeItem(askedKey());
  } catch {
    return;
  }
  const now = picked();
  const language = tongueOf(q.get("ui_locales"));
  const scheme = schemeOf(q.get("ui_theme"));
  keep({
    language: language !== asked.language && now.language === asked.language ? language : undefined,
    scheme: scheme !== asked.scheme && now.scheme === asked.scheme ? scheme : undefined,
  });
}

// within is the domain when this page may set cookies for it, or "": it must
// be the page's own host or one above it, and more than a top-level domain. A
// browser also refuses a domain that others register names in, such as co.uk;
// the look is then each console's own.
function within(domain: string): string {
  const host = window.location.hostname;
  const name = domain.toLowerCase();
  const sound = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(name) && !/^[\d.]+$/.test(name);
  return sound && (host === name || host.endsWith(`.${name}`)) ? name : "";
}

// shareLook takes the look_domain of config.json, or that there is none. The
// console calls it each time it has read the file. What this console kept by
// itself is shared if nothing is yet, and otherwise gives way.
export function shareLook(domain?: string) {
  const name = domain ? within(domain) : "";
  if (domain && !name) console.warn(`look_domain ${JSON.stringify(domain)} is not a domain above ${window.location.hostname}; the look is not shared`);
  const look = picked();
  shared = name;
  write(domainKey(), name);
  if (name) keep(look);
  fresh = {};
  tell();
}

// pickedLanguage is the language picked, or null while the browser's holds.
export function pickedLanguage(): Tongue | null {
  return picked().language ?? null;
}

export function keepLanguage(language: Tongue) {
  keep({ language });
}

// pickedScheme is the scheme picked, or null for none.
export function pickedScheme(): Scheme | null {
  return picked().scheme ?? null;
}

export function keepScheme(scheme: Scheme) {
  keep({ scheme });
}

// pickedAccent is the theme color that holds, and the color of one's own that
// stands for custom.
export function pickedAccent(): { accent: Accent; custom: string } {
  const { accent = defaultAccent, custom = defaultCustom } = picked();
  return { accent, custom };
}

export function keepAccent(accent: Accent, custom?: string) {
  keep({ accent, custom });
}

// lookParams are what a request to ward says of the look. ui_theme is always
// there, empty when none is picked: it tells ward to answer in kind.
export function lookParams(): Record<string, string> {
  if (!product) return {};
  const { language, scheme } = picked();
  return { ui_theme: scheme ?? "", ...(language && { ui_locales: tags[language] }) };
}

// askLook is lookParams for a sign-in, and remembers them for its answer,
// which has the same state.
export function askLook(state: string): Record<string, string> {
  if (product) sessionStorage.setItem(askedKey(), JSON.stringify({ state, ...picked() }));
  return lookParams();
}

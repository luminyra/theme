// What someone picked of how a console looks and speaks: the language and the
// scheme, kept in localStorage under the product's name. ward's login page
// offers the same two, so they travel with a sign-in: signIn sends what is
// picked here as ui_locales and ui_theme, and ward sends what was picked there
// back with the code. Whatever comes from outside is one of the values below,
// or is not read.

export const schemes = ["system", "light", "dark"] as const;
export type Scheme = (typeof schemes)[number];

// The languages of the consoles, by the tags ward knows them by.
const tags = { en: "en", zh: "zh-CN" } as const;
export type Tongue = keyof typeof tags;

let product = "";

const languageKey = (name: string) => `${name}.lang`;
const schemeKey = (name: string) => `${name}.scheme`;

export function read(key: string): string | null {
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

// openLook names the product whose picks these are. On the way back from ward
// it takes over what was picked on the login page, before anything is drawn.
export function openLook(name: string) {
  product = name;
  const q = new URLSearchParams(window.location.search);
  if (!q.has("state") || (!q.has("code") && !q.has("error"))) return;
  const language = (Object.keys(tags) as Tongue[]).find((l) => tags[l] === q.get("ui_locales"));
  if (language) keepLanguage(language);
  const scheme = schemes.find((s) => s === q.get("ui_theme"));
  if (scheme) keepScheme(scheme);
}

// pickedLanguage is the language picked, or null while the browser's holds.
export function pickedLanguage(): Tongue | null {
  const kept = read(languageKey(product));
  return kept ? (kept.startsWith("zh") ? "zh" : "en") : null;
}

export function keepLanguage(language: Tongue) {
  write(languageKey(product), language);
}

// pickedScheme is the scheme picked, or null for none.
export function pickedScheme(): Scheme | null {
  return schemes.find((s) => s === read(schemeKey(product))) ?? null;
}

export function keepScheme(scheme: Scheme) {
  write(schemeKey(product), scheme);
}

// lookParams are what a request to ward says of the look. ui_theme is always
// there, empty when none is picked: it tells ward to answer in kind.
export function lookParams(): Record<string, string> {
  if (!product) return {};
  const language = pickedLanguage();
  return { ui_theme: pickedScheme() ?? "", ...(language && { ui_locales: tags[language] }) };
}

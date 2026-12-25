import type { BackendModule, i18n, ResourceKey } from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { z } from "zod";
import zodEn from "zod/v4/locales/en.js";
import zodZh from "zod/v4/locales/zh-CN.js";

import kitEn from "../locales/en.json";
import { type Catalog, merge } from "./catalog";
import { formatIn } from "./format";
import { keepLanguage, onLook, openLook, pickedLanguage, type Tongue } from "./look";
import { addText, pageText, setPageText, texts } from "./text.ts";

export const languages = { en: "English", zh: "中文" } as const satisfies Record<Tongue, string>;
export type Language = keyof typeof languages;

// spoken is the language picked that is spoken now, or null for the browser's.
let spoken: Language | null = null;

// Texts are a console's: its instance of i18next, which its lib/text.ts makes,
// and its strings. English is bundled, as Chinese falls back to it; Chinese
// is a chunk of its own.
export interface Texts {
  i18n: i18n;
  en: Catalog;
  zh: () => Promise<{ default: Catalog }>;
}

// loadLanguage reads a language's strings, of every console on the page.
export const loadLanguage = (language: Language) => Promise.all(texts().map((i) => i.loadLanguages(language)));

// speak changes the language of every console on the page at once, or goes
// back to the browser's.
async function speak(language: Language | undefined) {
  if (language) await loadLanguage(language);
  await Promise.all(texts().map((i) => i.changeLanguage(language)));
}

// pickLanguage speaks a language from now on, and keeps it.
export function pickLanguage(language: Language) {
  keepLanguage(language);
  spoken = language;
  return speak(language);
}

// start loads the shared strings and a console's own over them, and settles
// once the language is there; what is drawn waits for it, so that no key and
// no English shows in its place. React has the instance from the
// I18nextProvider around the console.
function start({ i18n, en, zh }: Texts, language?: string) {
  const chinese: BackendModule = {
    type: "backend",
    init() {},
    read(lng, _ns, done) {
      if (lng !== "zh") return done(null, {});
      Promise.all([import("../locales/zh.json"), zh()]).then(
        ([shared, own]) => done(null, merge(shared.default, own.default) as ResourceKey),
        (e: unknown) => done(e instanceof Error ? e : String(e), false),
      );
    },
  };
  return i18n
    .use(chinese)
    .use(LanguageDetector)
    .init({
      resources: { en: { translation: merge(kitEn, en) } },
      partialBundledLanguages: true,
      supportedLngs: Object.keys(languages),
      nonExplicitSupportedLngs: true,
      load: "languageOnly",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      lng: language,
      detection: { order: ["navigator"], caches: [] },
    });
}

// startI18n starts the texts of the console that draws the page.
//
// The language follows the browser's until one is picked in the top bar,
// on ward's login page or in another console that shares its look; the
// pick is kept in the browser (lib/look).
// Dates and zod's validation messages follow it too.
export function startI18n({ name, ...own }: Texts & { name: string }) {
  setPageText(own.i18n);
  openLook(name);
  spoken = pickedLanguage();
  onLook(() => {
    const picked = pickedLanguage();
    if (picked === spoken) return;
    spoken = picked;
    void speak(picked ?? undefined);
  });
  // The detected language may be a region's, such as zh-CN.
  own.i18n.on("languageChanged", (lng) => {
    const zh = lng.startsWith("zh");
    document.documentElement.lang = zh ? "zh-CN" : "en";
    formatIn(lng);
    z.config(zh ? zodZh() : zodEn());
  });
  return start(own, spoken ?? undefined);
}

// addI18n starts the texts of a console embedded in the page, which speaks
// the page's language from then on.
export async function addI18n(own: Texts) {
  const language = () => pageText()?.language;
  addText(own.i18n);
  await start(own, language());
  // Another may have been picked meanwhile.
  if (language() && own.i18n.language !== language()) await own.i18n.changeLanguage(language());
}

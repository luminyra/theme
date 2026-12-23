import i18n, { type BackendModule, type ResourceKey } from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { z } from "zod";
import zodEn from "zod/v4/locales/en.js";
import zodZh from "zod/v4/locales/zh-CN.js";

import kitEn from "../locales/en.json";
import { type Catalog, merge } from "./catalog";
import { formatIn } from "./format";
import { keepLanguage, onLook, openLook, pickedLanguage, type Tongue } from "./look";

export const languages = { en: "English", zh: "中文" } as const satisfies Record<Tongue, string>;
export type Language = keyof typeof languages;

// spoken is the language picked that is spoken now, or null for the browser's.
let spoken: Language | null = null;

// pickLanguage speaks a language from now on, and keeps it.
export function pickLanguage(language: Language) {
  keepLanguage(language);
  spoken = language;
  return i18n.changeLanguage(language);
}

// startI18n loads the shared strings and the console's own over them, and
// settles once the detected language is there; the first render waits for
// it, so that no key and no English shows in its place. English is bundled,
// as Chinese falls back to it; Chinese is a chunk of its own.
//
// The language follows the browser's until one is picked in the top bar,
// on ward's login page or in another console that shares its look; the
// pick is kept in the browser (lib/look).
// Dates and zod's validation messages follow it too.
export function startI18n({ name, en, zh }: { name: string; en: Catalog; zh: () => Promise<{ default: Catalog }> }) {
  openLook(name);
  spoken = pickedLanguage();
  onLook(() => {
    const picked = pickedLanguage();
    if (picked === spoken) return;
    spoken = picked;
    void i18n.changeLanguage(picked ?? undefined);
  });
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
  // The detected language may be a region's, such as zh-CN.
  i18n.on("languageChanged", (lng) => {
    const zh = lng.startsWith("zh");
    document.documentElement.lang = zh ? "zh-CN" : "en";
    formatIn(lng);
    z.config(zh ? zodZh() : zodEn());
  });
  return i18n
    .use(chinese)
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: { en: { translation: merge(kitEn, en) } },
      partialBundledLanguages: true,
      supportedLngs: Object.keys(languages),
      nonExplicitSupportedLngs: true,
      load: "languageOnly",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      lng: spoken ?? undefined,
      detection: { order: ["navigator"], caches: [] },
    });
}

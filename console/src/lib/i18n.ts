import i18n, { type BackendModule, type ResourceKey } from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { z } from "zod";
import zodEn from "zod/v4/locales/en.js";
import zodZh from "zod/v4/locales/zh-CN.js";

import kitEn from "../locales/en.json";
import { type Catalog, merge } from "./catalog";
import { formatIn } from "./format";

export const languages = { en: "English", zh: "中文" } as const;
export type Language = keyof typeof languages;

// startI18n loads the shared strings and the console's own over them, and
// settles once the detected language is there; the first render waits for
// it, so that no key and no English shows in its place. English is bundled,
// as Chinese falls back to it; Chinese is a chunk of its own.
//
// The language follows the browser's until one is picked from the user
// menu; the pick is kept in localStorage as <name>.lang. Dates and zod's
// validation messages follow it too.
export function startI18n({ name, en, zh }: { name: string; en: Catalog; zh: () => Promise<{ default: Catalog }> }) {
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
      detection: { order: ["localStorage", "navigator"], lookupLocalStorage: `${name}.lang`, caches: ["localStorage"] },
    });
}

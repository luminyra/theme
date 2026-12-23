import { ChevronDown, Languages, Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";

import { type Language, languages, pickLanguage } from "./lib/i18n";
import type { Scheme } from "./lib/look";
import { useTheme } from "./theme-provider";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "./ui/dropdown-menu";

const icons = { system: Monitor, light: Sun, dark: Moon };

// LookMenus are the language and the scheme, for a page that has no top bar:
// the same two menus, in the same corner, as on ward's login page.
export function LookMenus() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const language = i18n.resolvedLanguage as Language;
  const Icon = icons[theme];
  const schemes: [Scheme, string][] = [
    ["system", t("nav.system")],
    ["light", t("nav.light")],
    ["dark", t("nav.dark")],
  ];
  return (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" className="gap-1.5 px-2.5 font-normal text-muted-foreground" aria-label={`${t("nav.language")}: ${languages[language]}`} />}>
          <Languages />
          {languages[language]}
          <ChevronDown className="size-3.5!" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-36">
          <DropdownMenuRadioGroup value={language} onValueChange={(l: Language) => pickLanguage(l)}>
            {(Object.keys(languages) as Language[]).map((l) => (
              <DropdownMenuRadioItem key={l} value={l} lang={l === "zh" ? "zh-CN" : l} closeOnClick>
                {languages[l]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`${t("nav.appearance")}: ${schemes.find(([s]) => s === theme)?.[1]}`} />}>
          <Icon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-40">
          <DropdownMenuRadioGroup value={theme} onValueChange={(s: Scheme) => setTheme(s)}>
            {schemes.map(([s, label]) => {
              const Mark = icons[s];
              return (
                <DropdownMenuRadioItem key={s} value={s} closeOnClick>
                  <Mark />
                  {label}
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

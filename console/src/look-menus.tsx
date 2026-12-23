import { Languages, Monitor, Moon, Palette, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { AccentPicker } from "./accent-picker";
import { type Language, languages, pickLanguage } from "./lib/i18n";
import type { Scheme } from "./lib/look";
import { useTheme } from "./theme-provider";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

// LookMenus are the language, the theme color and the scheme, buttons alike in
// the top bar of a console. Each opens its menu, with the pick that holds
// marked. A page before the console has the two that ward's login page has:
// plain leaves the color out.
export function LookMenus({ plain = false }: { plain?: boolean }) {
  const { t, i18n } = useTranslation();
  const { theme, setTheme, accent } = useTheme();
  const language = i18n.resolvedLanguage as Language;
  const schemes = { system: [t("nav.system"), Monitor], light: [t("nav.light"), Sun], dark: [t("nav.dark"), Moon] } as const;
  const [scheme, Icon] = schemes[theme];
  return (
    <div className="flex items-center sm:gap-1">
      <LookMenu label={`${t("nav.language")}: ${languages[language]}`} icon={<Languages />}>
        <DropdownMenuRadioGroup value={language} onValueChange={pickLanguage}>
          {(Object.keys(languages) as Language[]).map((l) => (
            // Each in its own words, for whoever does not read the page's.
            <DropdownMenuRadioItem key={l} value={l} lang={l === "zh" ? "zh-CN" : l} closeOnClick>
              {languages[l]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </LookMenu>
      {!plain && (
        <LookMenu label={`${t("accent.label")}: ${t(`accent.names.${accent}`)}`} icon={<Palette />}>
          <AccentPicker menu className="max-w-44 p-2" />
        </LookMenu>
      )}
      <LookMenu label={`${t("nav.appearance")}: ${scheme}`} icon={<Icon />}>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {(Object.keys(schemes) as Scheme[]).map((s) => {
            const [name, Mark] = schemes[s];
            return (
              <DropdownMenuRadioItem key={s} value={s} closeOnClick>
                <Mark />
                {name}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </LookMenu>
    </div>
  );
}

function LookMenu({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label={label} />} />}>{icon}</TooltipTrigger>
        <TooltipContent side="bottom">{label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-auto min-w-36">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import { Languages, Moon, Palette, Sun } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { AccentPicker } from "./accent-picker";
import { languages, loadLanguage, pickLanguage } from "./lib/i18n";
import { fade } from "./lib/fade";
import { useTheme } from "./theme-provider";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

const systemScheme = "(prefers-color-scheme: dark)";

function subscribeToScheme(onChange: () => void) {
  const media = matchMedia(systemScheme);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// LookMenus puts the language, theme color and scheme in the top bar.
// On pages before the console, plain leaves the color out.
export function LookMenus({ plain = false }: { plain?: boolean }) {
  const { t, i18n } = useTranslation();
  const { theme, setTheme, accent } = useTheme();
  const systemDark = useSyncExternalStore(subscribeToScheme, () => matchMedia(systemScheme).matches);
  const dark = theme === "dark" || (theme === "system" && systemDark);
  const nextLanguage = i18n.resolvedLanguage === "zh" ? "en" : "zh";
  const nextScheme = dark ? "light" : "dark";

  async function switchLanguage() {
    // Load the catalog before taking the outgoing snapshot so the fade
    // captures both languages, even on the first switch to Chinese.
    await loadLanguage(nextLanguage);
    fade(() => { void pickLanguage(nextLanguage); });
  }

  return (
    <div className="flex items-center sm:gap-1">
      <LookButton label={t("finder.language", { name: languages[nextLanguage] })} onClick={switchLanguage}>
        <Languages />
      </LookButton>
      {!plain && (
        <LookMenu label={`${t("accent.label")}: ${t(`accent.names.${accent}`)}`} icon={<Palette />}>
          <AccentPicker menu className="max-w-44 p-2" />
        </LookMenu>
      )}
      <LookButton label={t("finder.scheme", { name: t(`nav.${nextScheme}`) })} onClick={() => setTheme(nextScheme)}>
        {dark ? <Sun /> : <Moon />}
      </LookButton>
    </div>
  );
}

function LookButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label={label} onClick={onClick} />}>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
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

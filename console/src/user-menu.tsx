import { ChevronDown, Languages, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { AccentPicker } from "./accent-picker";
import { type Language, languages } from "./lib/i18n";
import { MemberAvatar } from "./member-avatar";
import { type Theme, useTheme } from "./theme-provider";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";

// SchemeToggle flips between light and dark from the header; the user menu still offers following the system.
export function SchemeToggle() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative overflow-hidden rounded-full text-muted-foreground max-md:text-sidebar-foreground max-md:hover:bg-white/10 max-md:[&_svg]:text-sidebar-foreground"
      aria-label={dark ? t("nav.light") : t("nav.dark")}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        setTheme(dark ? "light" : "dark", { x: box.left + box.width / 2, y: box.top + box.height / 2 });
      }}
    >
      {/* Not popLayout, which injects a <style> that the CSP blocks. */}
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={dark ? "sun" : "moon"}
          className="grid place-items-center"
          initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {dark ? <Sun /> : <Moon />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

// Who is the person signed in, as the user menu shows them.
export interface Who {
  name: string;
  avatar?: string;
  // line stands under the name in the top bar: a role, or the server.
  line: string;
  // details are the lines under the name in the menu.
  details: string[];
}

// UserMenu is the top bar's menu of whoever signed in: their name, the
// console's own items, the language, the look and signing out.
export function UserMenu({ who, children, onSignOut }: { who: Who; children?: ReactNode; onSignOut: () => void }) {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const schemes: [Theme, string, typeof Sun][] = [
    ["system", t("nav.system"), Monitor],
    ["light", t("nav.light"), Sun],
    ["dark", t("nav.dark"), Moon],
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-3 rounded-full py-0.5 pr-1 pl-0.5 text-foreground outline-ring md:hover:opacity-90 max-md:text-sidebar-foreground max-md:outline-sidebar-ring focus-visible:outline-2">
        <MemberAvatar name={who.name} src={who.avatar} />
        <span className="hidden max-w-40 text-left text-sm leading-tight sm:grid">
          <span className="truncate font-medium">{who.name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{who.line}</span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground max-md:text-sidebar-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-60 rounded-2xl p-3" side="bottom" align="end" sideOffset={14}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 font-normal">
            <MemberAvatar name={who.name} src={who.avatar} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-foreground">{who.name}</span>
              {who.details.map((line) => (
                <span key={line} className="truncate text-xs">{line}</span>
              ))}
            </span>
          </DropdownMenuLabel>
          {children}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("nav.language")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={i18n.resolvedLanguage} onValueChange={(lng: Language) => i18n.changeLanguage(lng)}>
            {(Object.keys(languages) as Language[]).map((lng) => (
              <DropdownMenuRadioItem key={lng} value={lng} closeOnClick={false}>
                <Languages />
                {languages[lng]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("nav.appearance")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(v: Theme, d) => {
              const e = d.event as MouseEvent | undefined;
              setTheme(v, e && e.clientX ? { x: e.clientX, y: e.clientY } : undefined);
            }}
          >
            {schemes.map(([value, label, Icon]) => (
              <DropdownMenuRadioItem key={value} value={value} closeOnClick={false}>
                <Icon />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("accent.label")}</DropdownMenuLabel>
          <AccentPicker menu className="max-w-56 px-2 pt-1 pb-2" />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onSignOut}>
          <LogOut />
          {t("nav.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

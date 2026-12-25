import { useNavigate } from "@tanstack/react-router";
import { Command } from "cmdk";
import { cn } from "cn";
import { Clock, CornerDownLeft, Languages, LogOut, type LucideIcon, Monitor, Moon, Palette, Search, Sun } from "lucide-react";
import { createContext, type ReactNode, useContext, useState } from "react";
import { useTranslation } from "react-i18next";

import { useProduct } from "./console";
import { accents } from "./lib/accent";
import { match } from "./lib/finder";
import { type HostRows, useHost } from "./lib/host";
import { type Language, languages, pickLanguage } from "./lib/i18n";
import { type Place, readRecent, remember } from "./lib/recent";
import { type Theme, useTheme } from "./theme-provider";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { Kbd } from "./ui/kbd";

const Pick = createContext<{ open: (place: Place) => void; run: (action: () => unknown) => void }>({ open: () => {}, run: () => {} });

// CommandPalette is a console's global search, opened from the top bar or
// with ⌘K / Ctrl K and picked from by the keyboard: the places opened last,
// before anything is typed, then the console's own groups as children, then
// the preferences. What is typed is the console's to keep, as it looks things
// up by it. In a unified console the host's rows follow them. tip is a hint
// at the foot while nothing is typed.
export function CommandPalette({ open, onOpenChange, query, onQueryChange, placeholder, tip, loading, onSignOut, children }: { open: boolean; onOpenChange: (open: boolean) => void; query: string; onQueryChange: (query: string) => void; placeholder?: string; tip?: string; loading?: boolean; onSignOut: () => void; children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const { name } = useProduct();
  const { setTheme, setAccent } = useTheme();
  const navigate = useNavigate();
  const host = useHost();
  const [recent, setRecent] = useState(() => readRecent(name));
  const typed = query.trim();

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) onQueryChange("");
    else setRecent(readRecent(name));
  };
  const run = (action: () => unknown) => {
    close(false);
    void action();
  };
  const visit = (place: Place) => {
    if (place.title) remember(name, place);
    run(() => navigate({ to: place.path as "/", search: place.search as never }));
  };
  const schemes: [Theme, string, LucideIcon][] = [
    ["light", t("nav.light"), Sun],
    ["dark", t("nav.dark"), Moon],
    ["system", t("nav.system"), Monitor],
  ];
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent showCloseButton={false} className="top-[12vh] max-w-[calc(100%-2rem)] translate-y-0 gap-0 overflow-hidden rounded-2xl! p-0 shadow-2xl ring-border sm:max-w-2xl">
        <DialogTitle className="sr-only">{t("finder.title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("finder.description")}</DialogDescription>
        <Command loop filter={match} className="flex flex-col" label={t("finder.title")}>
          <div className="flex h-14 items-center gap-3 border-b px-5">
            <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Command.Input value={query} onValueChange={onQueryChange} placeholder={placeholder ?? t("finder.placeholder")} className="h-full flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
            <Kbd className="shrink-0">Esc</Kbd>
          </div>
          <Command.List className="max-h-[min(28rem,60vh)] scroll-py-2 overflow-y-auto overscroll-contain p-2 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pt-3 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground">
            {loading && typed ? <Command.Loading className="px-3 py-2 text-xs text-muted-foreground">{t("common.loading")}</Command.Loading> : null}
            <Command.Empty className="flex flex-col items-center gap-2 py-12 text-sm text-muted-foreground">
              <Search className="size-6 opacity-40" aria-hidden="true" />
              {t("finder.empty", { query: typed })}
            </Command.Empty>
            <Pick value={{ open: visit, run }}>
              {!typed && recent.length > 0 && (
                <PaletteGroup heading={t("finder.recent")}>
                  {recent.map((p) => (
                    <PaletteRow key={p.path + JSON.stringify(p.search ?? "")} value={`recent ${p.path} ${JSON.stringify(p.search ?? "")}`} keywords={[p.title ?? ""]} icon={Clock} title={p.title ?? ""} sub={p.sub} opens={p} />
                  ))}
                </PaletteGroup>
              )}

              {children}

              {host && <HostGroups groups={host.rows(typed)} />}

              <PaletteGroup heading={t("finder.preferences")}>
                {schemes.map(([value, label, Icon]) => (
                  <PaletteRow key={value} value={`scheme ${value}`} keywords={[label, t("nav.appearance")]} icon={Icon} title={t("finder.scheme", { name: label })} runs={() => setTheme(value)} />
                ))}
                {accents
                  .filter((a) => a !== "custom")
                  .map((a) => (
                    <PaletteRow key={a} value={`accent ${a}`} keywords={[t(`accent.names.${a}`), t("accent.label")]} icon={Palette} title={t("accent.use", { name: t(`accent.names.${a}`) })} runs={() => setAccent(a)} />
                  ))}
                {(Object.keys(languages) as Language[])
                  .filter((lng) => lng !== i18n.resolvedLanguage)
                  .map((lng) => (
                    <PaletteRow key={lng} value={`language ${lng}`} keywords={[languages[lng], t("nav.language")]} icon={Languages} title={t("finder.language", { name: languages[lng] })} runs={() => pickLanguage(lng)} />
                  ))}
                <PaletteRow value="sign out" keywords={[t("nav.signOut")]} icon={LogOut} title={t("nav.signOut")} tone="destructive" runs={onSignOut} />
              </PaletteGroup>
            </Pick>
          </Command.List>
          <div className="flex items-center gap-4 border-t bg-muted/40 px-5 py-2.5 text-xs text-muted-foreground">
            <Hint keys={["↑", "↓"]}>{t("finder.move")}</Hint>
            <Hint keys={[<CornerDownLeft key="enter" className="size-3" />]}>{t("finder.openHint")}</Hint>
            <Hint keys={["Esc"]}>{t("finder.close")}</Hint>
            {!typed && tip && <span className="ml-auto max-sm:hidden">{tip}</span>}
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

export function PaletteGroup({ heading, children }: { heading: string; children: ReactNode }) {
  return <Command.Group heading={heading}>{children}</Command.Group>;
}

// HostGroups are the rows that a unified console adds to every command menu, and
// has in its own.
export function HostGroups({ groups }: { groups: HostRows[] }) {
  return groups.map((group) => (
    <PaletteGroup key={group.heading} heading={group.heading}>
      {group.rows.map(({ logo, value, ...row }) => (
        <PaletteRow key={value} value={`host ${value}`} keywords={[row.title, ...(row.keywords ?? [])]} icon={row.icon} mark={logo && <img src={logo} alt="" width={32} height={32} className="size-8 rounded-[22%]" />} title={row.title} sub={row.sub} runs={row.runs} />
      ))}
    </PaletteGroup>
  ));
}

// PaletteRow is one result: an icon in a tile or a mark, its title and a line
// under it, a badge, and the Enter key on the picked row. It opens a place,
// kept as opened recently if it has a title, or runs an action; either closes
// the palette. value tells rows apart, and keywords find them.
export function PaletteRow({ value, keywords, icon: Icon, mark, title, sub, badge, tone, opens, runs }: { value: string; keywords?: (string | undefined)[]; icon?: LucideIcon; mark?: ReactNode; title: string; sub?: string; badge?: string; tone?: "destructive"; opens?: Place; runs?: () => unknown }) {
  const pick = useContext(Pick);
  return (
    <Command.Item
      value={value}
      keywords={keywords?.filter((k): k is string => !!k)}
      onSelect={() => (opens ? pick.open(opens) : pick.run(() => runs?.()))}
      className={cn("group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm outline-none select-none data-[selected=true]:bg-brand-wash", tone === "destructive" && "text-destructive")}
    >
      {mark ? (
        <span className="grid size-8 shrink-0 place-items-center">{mark}</span>
      ) : (
        Icon && (
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg border bg-card text-muted-foreground group-data-[selected=true]:border-transparent group-data-[selected=true]:text-brand-ink", tone === "destructive" && "text-destructive group-data-[selected=true]:text-destructive")} aria-hidden="true">
            <Icon className="size-4" />
          </span>
        )
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{title}</span>
        {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
      {badge && <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">{badge}</span>}
      <CornerDownLeft className="size-4 shrink-0 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100" aria-hidden="true" />
    </Command.Item>
  );
}

function Hint({ keys, children }: { keys: ReactNode[]; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {keys.map((k, i) => (
        <Kbd key={i} className="min-w-5 justify-center">
          {k}
        </Kbd>
      ))}
      {children}
    </span>
  );
}

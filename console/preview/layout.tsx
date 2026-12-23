import { CommandPalette, PaletteGroup, PaletteRow } from "@luminyra/console/command-palette";
import { Crumbs } from "@luminyra/console/crumbs";
import { type CommandMenuProps, Shell } from "@luminyra/console/shell";
import { Sidebar } from "@luminyra/console/sidebar";
import { UserMenu } from "@luminyra/console/user-menu";
import { Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { ChartSpline, LayoutDashboard, LogIn, type LucideIcon, MessageSquareWarning, SquarePen, Table2, ToggleRight } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { items } from "./data";

type Page = "overview" | "lists" | "forms" | "charts" | "states" | "base" | "signIn";

const pages: { to: string; label: Page; icon: LucideIcon }[] = [
  { to: "/lists", label: "lists", icon: Table2 },
  { to: "/forms", label: "forms", icon: SquarePen },
  { to: "/charts", label: "charts", icon: ChartSpline },
  { to: "/states", label: "states", icon: MessageSquareWarning },
  { to: "/base", label: "base", icon: ToggleRight },
  { to: "/sign-in", label: "signIn", icon: LogIn },
];
const home = { to: "/", label: "overview" as Page, icon: LayoutDashboard };

const within = (pathname: string, to: string) => pathname === to || (to !== "/" && pathname.startsWith(`${to}/`));

// Layout is the preview's own console: it hands the shell its sidebar, its
// command menu, its user and the crumbs of each page.
export function Layout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const nav = (p: typeof home) => ({ to: p.to, label: t(`nav.pages.${p.label}`), icon: p.icon, active: within(pathname, p.to), ...(p.label === "states" && { count: 3, countLabel: t("demo.failed") }) });
  const list = { label: t("nav.pages.lists"), to: "/lists" };
  const name = /^\/lists\/(.+)/.exec(pathname)?.[1];
  return (
    <Shell
      sidebar={<Sidebar tagline={t("nav.tagline")} groups={[{ items: [nav(home)] }, { title: t("nav.parts"), items: pages.map(nav) }]} />}
      menu={CommandMenu}
      user={<UserMenu who={{ name: "Ada Example", line: "admin", details: ["admin", "console.example.com"] }} onSignOut={() => void navigate({ to: "/sign-in" })} />}
    >
      {name && <Crumbs items={[list, { label: decodeURIComponent(name) }]} back={list} />}
      <Outlet />
    </Shell>
  );
}

function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} query={query} onQueryChange={setQuery} onSignOut={() => void navigate({ to: "/sign-in" })}>
      <PaletteGroup heading={t("demo.pages")}>
        {[home, ...pages].map((p) => (
          <PaletteRow key={p.to} value={`page ${p.to}`} keywords={[t(`nav.pages.${p.label}`)]} icon={p.icon} title={t(`nav.pages.${p.label}`)} opens={{ path: p.to }} />
        ))}
      </PaletteGroup>
      {query.trim() !== "" && (
        <PaletteGroup heading={t("demo.items")}>
          {items.map((i) => (
            <PaletteRow key={i.name} value={`item ${i.name}`} keywords={[i.name]} icon={Table2} title={i.name} sub={i.kind} opens={{ title: i.name, sub: i.kind, path: `/lists/${i.name}` }} />
          ))}
        </PaletteGroup>
      )}
    </CommandPalette>
  );
}

import { useLocation } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { type ComponentType, type ReactNode, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { CrumbsPlace } from "./crumbs";
import { LookMenus } from "./look-menus";
import { Brand } from "./sidebar";
import { Button } from "./ui/button";
import { Kbd } from "./ui/kbd";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "./ui/sidebar";

// CommandMenuProps are those of a console's command menu, which the shell
// opens.
export interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// The sidebar remembers whether it is open in a cookie, as shadcn's does.
function sidebarOpen(): boolean {
  return !document.cookie.split("; ").includes("sidebar_state=false");
}

// Shell is a signed-in console: its sidebar, and beside it, past a hairline,
// the top bar, with the look, and the page, whose blocks rise in turn as the
// route changes (.page-enter in styles.css). menu is the command menu, best
// loaded lazily, and user the UserMenu.
export function Shell({ sidebar, menu, user, children }: { sidebar: ReactNode; menu: ComponentType<CommandMenuProps>; user: ReactNode; children: ReactNode }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  const [place, setPlace] = useState<HTMLElement | null>(null);
  return (
    <SidebarProvider defaultOpen={sidebarOpen()}>
      {sidebar}
      <SidebarInset className="min-w-0">
        <div className="flex flex-1 flex-col bg-background">
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-sidebar/95 px-3 backdrop-blur-sm sm:gap-3 sm:px-6 lg:px-8">
            <SidebarTrigger variant="ghost" className="-ml-2 size-9 rounded-lg text-muted-foreground" />
            {/* The narrowest phones have room for the mark alone. */}
            <div className="md:hidden max-[22rem]:[&_a>span]:hidden">
              <Brand />
            </div>
            <div ref={setPlace} className="hidden min-w-0 flex-1 md:block" />
            <Finder menu={menu} />
            <div className="flex shrink-0 items-center gap-1 sm:gap-3">
              <LookMenus />
              {user}
            </div>
          </header>
          <main key={pathname} className="page-enter mx-auto w-full max-w-[82rem] flex-1 p-4 pb-16 sm:p-6 lg:px-8">
            <CrumbsPlace value={place}>{children}</CrumbsPlace>
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

// Finder opens the command menu, from its button or with ⌘K / Ctrl+K. The
// menu is drawn once it was first asked for.
function Finder({ menu: Menu }: { menu: ComponentType<CommandMenuProps> }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const show = (next: boolean) => {
    if (next) setLoaded(true);
    setOpen(next);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setLoaded(true);
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <>
      <Button variant="outline" className="h-8 gap-2 rounded-lg border-border bg-background font-normal text-muted-foreground shadow-none! ml-auto shrink-0 max-lg:size-9 max-lg:border-transparent max-lg:bg-transparent max-lg:px-0 lg:w-56 lg:justify-start" onClick={() => show(true)} aria-label={t("finder.open")}>
        <Search data-icon="inline-start" />
        <span className="hidden lg:inline">{t("finder.button")}</span>
        <Kbd className="ml-auto hidden lg:inline-flex">{mac ? "⌘K" : "Ctrl K"}</Kbd>
      </Button>
      {loaded && (
        <Suspense fallback={null}>
          <Menu open={open} onOpenChange={show} />
        </Suspense>
      )}
    </>
  );
}

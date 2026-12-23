import { useLocation } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { type ComponentType, type ReactNode, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Brand } from "./sidebar";
import { Button } from "./ui/button";
import { Kbd } from "./ui/kbd";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "./ui/sidebar";
import { SchemeToggle } from "./user-menu";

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

// Shell is a signed-in console: its sidebar, and on a sheet torn off it the
// top bar and the page, whose blocks rise in turn as the route changes
// (.page-enter in styles.css). menu is the command menu, best loaded lazily,
// and user the UserMenu.
export function Shell({ sidebar, menu, user, children }: { sidebar: ReactNode; menu: ComponentType<CommandMenuProps>; user: ReactNode; children: ReactNode }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  return (
    <SidebarProvider defaultOpen={sidebarOpen()}>
      {sidebar}
      <SidebarInset className="min-w-0 bg-sidebar">
        <div className="flex flex-1 flex-col bg-background md:torn">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 bg-background/95 px-3 backdrop-blur-sm max-md:bg-sidebar max-md:text-sidebar-foreground sm:px-6 lg:px-12">
            <SidebarTrigger variant="ghost" className="-ml-2 size-9 rounded-lg text-muted-foreground max-md:text-sidebar-foreground max-md:hover:bg-white/10 max-md:[&_svg]:text-sidebar-foreground" />
            <div className="md:hidden">
              <Brand />
            </div>
            <Finder menu={menu} />
            <div className="flex items-center gap-2 sm:ml-auto sm:gap-3">
              <SchemeToggle />
              {user}
            </div>
          </header>
          <main key={pathname} className="page-enter mx-auto w-full max-w-[82rem] flex-1 p-4 pb-20 sm:p-6 lg:px-12 lg:pt-6">
            {children}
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
      <Button variant="outline" className="h-9 gap-2.5 rounded-lg border-transparent bg-muted font-normal text-muted-foreground shadow-none max-md:text-sidebar-foreground max-md:hover:bg-white/10 max-md:[&_svg]:text-sidebar-foreground max-sm:ml-auto max-sm:size-9 max-sm:bg-transparent max-sm:px-0 max-sm:shadow-none sm:w-64 sm:justify-start xl:w-[26rem]" onClick={() => show(true)} aria-label={t("finder.open")}>
        <Search data-icon="inline-start" />
        <span className="hidden sm:inline">{t("finder.button")}</span>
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

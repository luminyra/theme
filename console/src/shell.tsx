import { useLocation } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { type ComponentType, type CSSProperties, type ReactNode, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { CrumbsPlace } from "./crumbs";
import { FinderContext, type Host, useHost } from "./lib/host";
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

interface ShellProps {
  sidebar: ReactNode;
  menu: ComponentType<CommandMenuProps>;
  user: ReactNode;
  children: ReactNode;
  // width is the open sidebar's, when it holds more than a list of pages.
  width?: string;
  // page names what the main part shows, by which its blocks rise anew; a
  // console embedded in it sees to its own pages. The address, if not given.
  page?: string;
}

// Shell is a signed-in console: its sidebar, and beside it, past a hairline,
// the top bar, with the look, and the page, whose blocks rise in turn as the
// route changes (.page-enter in styles.css). menu is the command menu, best
// loaded lazily, and user the UserMenu.
//
// Embedded in the page of a unified console it draws none of that: the
// sidebar's groups go into the host's panel, the crumbs into its top bar, and
// the command menu opens from its button.
export function Shell(props: ShellProps) {
  const host = useHost();
  return host ? <Embedded host={host} {...props} /> : <Frame {...props} />;
}

function Embedded({ host, sidebar, menu, children }: ShellProps & { host: Host }) {
  const pathname = useLocation({ select: (l) => l.pathname });
  const finder = useContext(FinderContext);
  const take = finder?.take;
  useEffect(() => take?.(), [take]);
  return (
    <>
      {host.panel && createPortal(sidebar, host.panel)}
      {finder?.asked && <Opened menu={menu} open={finder.open} onOpenChange={finder.show} />}
      <div key={pathname} className="page-enter">
        {children}
      </div>
    </>
  );
}

function Frame({ sidebar, menu, user, children, width, page }: ShellProps) {
  const pathname = useLocation({ select: (l) => l.pathname });
  const [place, setPlace] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  // How many embedded consoles have a menu of their own: one, or none.
  const [taken, setTaken] = useState(0);
  const take = useCallback(() => {
    setTaken((n) => n + 1);
    return () => setTaken((n) => n - 1);
  }, []);
  const finder = useMemo(
    () => ({
      open,
      asked,
      show: (next: boolean) => {
        if (next) setAsked(true);
        setOpen(next);
      },
      take,
    }),
    [open, asked, take],
  );
  return (
    <SidebarProvider defaultOpen={sidebarOpen()} style={width ? ({ "--sidebar-width": width } as CSSProperties) : undefined}>
      <FinderContext value={finder}>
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
              <FinderButton />
              <div className="flex shrink-0 items-center gap-1 sm:gap-3">
                <LookMenus />
                {user}
              </div>
            </header>
            <main key={page ?? pathname} className="page-enter mx-auto w-full max-w-[82rem] flex-1 p-4 pb-16 sm:p-6 lg:px-8">
              <CrumbsPlace value={place}>{children}</CrumbsPlace>
            </main>
          </div>
        </SidebarInset>
        {asked && !taken && <Opened menu={menu} open={open} onOpenChange={finder.show} />}
      </FinderContext>
    </SidebarProvider>
  );
}

// Opened is the command menu, drawn once it was first asked for.
function Opened({ menu: Menu, ...props }: CommandMenuProps & { menu: ComponentType<CommandMenuProps> }) {
  return (
    <Suspense fallback={null}>
      <Menu {...props} />
    </Suspense>
  );
}

// FinderButton opens the command menu, as ⌘K / Ctrl+K does.
function FinderButton() {
  const { t } = useTranslation();
  const { open, show } = useContext(FinderContext)!;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        show(!open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, show]);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <Button variant="outline" className="h-8 gap-2 rounded-lg border-border bg-background font-normal text-muted-foreground shadow-none! ml-auto shrink-0 max-lg:size-9 max-lg:border-transparent max-lg:bg-transparent max-lg:px-0 lg:w-56 lg:justify-start" onClick={() => show(true)} aria-label={t("finder.open")}>
      <Search data-icon="inline-start" />
      <span className="hidden lg:inline">{t("finder.button")}</span>
      <Kbd className="ml-auto hidden lg:inline-flex">{mac ? "⌘K" : "Ctrl K"}</Kbd>
    </Button>
  );
}

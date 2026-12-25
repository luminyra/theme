import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

import { useProduct } from "./console";
import { useHost } from "./lib/host";
import { Logo } from "./logo";
import { Sidebar as SidebarRoot, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar } from "./ui/sidebar";

export interface NavItem {
  to: string;
  // search goes with the address, such as the app picked in a host.
  search?: Record<string, string>;
  label: string;
  icon: LucideIcon;
  active: boolean;
  // count is how much waits on the page, countLabel what that means.
  count?: number;
  countLabel?: string;
}

export interface NavGroup {
  title?: string;
  // head stands over the group's pages, such as a menu of what they are of.
  head?: ReactNode;
  items: NavItem[];
}

// Brand is the product's mark and name, linking home; without a tagline
// under the name it is smaller, for the top bar of a phone.
export function Brand({ tagline }: { tagline?: string }) {
  const { name } = useProduct();
  return (
    <Link to="/" aria-label={name} className="flex items-center gap-2.5 rounded-md outline-sidebar-ring focus-visible:outline-2">
      <Logo className={tagline ? "size-8 shrink-0" : "size-7 shrink-0"} />
      <span className="flex flex-col leading-none group-data-[collapsible=icon]:hidden">
        <span className="text-lg leading-none font-semibold tracking-tight">{name}</span>
        {tagline && <span className="mt-1 text-xs leading-none text-sidebar-muted">{tagline}</span>}
      </span>
    </Link>
  );
}

// Sidebar is the way around a console, beside the page. head stands over all its
// groups. Embedded in a unified console, the groups alone are drawn, in the
// host's panel.
export function Sidebar({ tagline, head, groups }: { tagline: string; head?: ReactNode; groups: NavGroup[] }) {
  if (useHost()) return <NavGroups head={head} groups={groups} />;
  return (
    <SidebarRoot collapsible="icon" role="navigation">
      <SidebarHeader className="flex-row items-center px-5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 h-14 border-b">
        <Brand tagline={tagline} />
      </SidebarHeader>
      <SidebarContent>
        <NavGroups head={head} groups={groups} />
      </SidebarContent>
      {/* Inside the sidebar's edge: past it, the rail widens the sidebar's
          layer, and headless Chromium painted parts of that strip in the
          sidebar's color. */}
      <SidebarRail className="w-2 group-data-[side=left]:right-0 after:start-auto after:end-0 ltr:translate-x-0" />
    </SidebarRoot>
  );
}

// NavGroups lists the pages of a console by group.
export function NavGroups({ head, groups }: { head?: ReactNode; groups: NavGroup[] }) {
  const { setOpenMobile } = useSidebar();
  return (
    <>
      {head && <div className="pt-3">{head}</div>}
      {groups.map((group, i) => (
        <SidebarGroup key={group.title ?? i} className="px-3 py-1.5 group-data-[collapsible=icon]:px-0">
          {group.title && <SidebarGroupLabel className="mb-1 text-xs font-normal text-sidebar-muted">{group.title}</SidebarGroupLabel>}
          {group.head && <div className="mb-1.5">{group.head}</div>}
          <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
            {group.items.map((item) => (
              <SidebarMenuItem key={item.to}>
                {/* The selected page's tab slides to it from the last one. It sits
                    behind the button, which clips what overflows it. */}
                {item.active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-lg bg-sidebar-accent group-data-[collapsible=icon]:inset-x-auto group-data-[collapsible=icon]:left-1/2 group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:-translate-x-1/2 before:absolute before:inset-y-2 before:left-0 before:w-0.75 before:rounded-full before:bg-brand" aria-hidden="true" />}
                <SidebarMenuButton
                  isActive={item.active}
                  tooltip={item.label}
                  className="gap-2.5 rounded-lg px-2.5 font-normal text-sidebar-muted ring-sidebar-ring group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! relative z-1 transition-colors duration-200 hover:bg-sidebar-foreground/5 hover:text-sidebar-foreground data-active:bg-transparent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:hover:bg-transparent data-active:hover:text-sidebar-accent-foreground [&_svg]:size-[1.125rem]! [&_svg]:text-current h-8.5"
                  render={<Link to={item.to as "/"} search={item.search as never} aria-label={item.label} aria-current={item.active ? "page" : undefined} onClick={() => setOpenMobile(false)} />}
                >
                  <item.icon />
                  <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                  {!!item.count && (
                    <span className="ml-auto rounded-full bg-waiting-wash px-2 py-0.5 text-xs font-medium text-warning tabular-nums group-data-[collapsible=icon]:hidden" aria-label={item.countLabel}>
                      {item.count}
                    </span>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}

// switcherTrigger is the look of a menu at the head of the sidebar that
// changes what the pages under it are of.
export const switcherTrigger = "flex h-10 w-full items-center gap-2.5 rounded-lg border bg-card px-2 text-left text-sm outline-sidebar-ring transition-colors hover:bg-background focus-visible:outline-2 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0";

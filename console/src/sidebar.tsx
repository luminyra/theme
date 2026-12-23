import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "cn";

import { useProduct } from "./console";
import { Logo } from "./logo";
import { Sidebar as SidebarRoot, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar } from "./ui/sidebar";

export interface NavItem {
  to: string;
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
        <span className="text-xl font-semibold tracking-tight">{name}</span>
        {tagline && <span className="mt-1 text-xs text-sidebar-muted">{tagline}</span>}
      </span>
    </Link>
  );
}

// Sidebar is the way around a console, on the field. head stands over all its
// groups; roomy sets its pages further apart, for a console with few.
export function Sidebar({ tagline, head, groups, roomy }: { tagline: string; head?: ReactNode; groups: NavGroup[]; roomy?: boolean }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarRoot collapsible="icon" role="navigation">
      <SidebarHeader className={cn("justify-center px-7 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0", roomy ? "h-16" : "h-[4.5rem]")}>
        <Brand tagline={tagline} />
      </SidebarHeader>
      <SidebarContent>
        {head}
        {groups.map((group, i) => (
          <SidebarGroup key={group.title ?? i} className="px-4 py-1 group-data-[collapsible=icon]:px-0">
            {group.title && <SidebarGroupLabel className="mb-1 text-xs font-medium text-sidebar-muted">{group.title}</SidebarGroupLabel>}
            {group.head}
            <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
              {group.items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  {/* The selected page's tab slides to it from the last one. It sits
                      behind the button, which clips what overflows it. */}
                  {item.active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-lg ticket [--notch:5px] [--stub:calc(100%-2.25rem)] bg-[light-dark(#ffffff,#e8edf9)] group-data-[collapsible=icon]:mask-none group-data-[collapsible=icon]:inset-x-auto group-data-[collapsible=icon]:left-1/2 group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:-translate-x-1/2" transition={{ type: "spring", bounce: 0.18, duration: 0.45 }} aria-hidden="true" />}
                  <SidebarMenuButton
                    isActive={item.active}
                    tooltip={item.label}
                    className={cn("gap-3 rounded-lg px-3 font-medium text-sidebar-muted ring-sidebar-ring group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! relative z-1 transition-colors duration-200 hover:bg-white/10 hover:text-sidebar-foreground data-active:bg-transparent data-active:font-medium data-active:text-on-tint data-active:hover:bg-transparent data-active:hover:text-on-tint [&_svg]:size-[1.125rem]! [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-spring [&_svg]:text-current", roomy ? "h-10" : "h-9")}
                    render={<Link to={item.to as "/"} aria-label={item.label} aria-current={item.active ? "page" : undefined} onClick={() => setOpenMobile(false)} />}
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
      </SidebarContent>
      {/* Inside the sidebar's edge: past it, the rail widens the sidebar's
          layer, and headless Chromium painted parts of that strip in the
          sidebar's color. */}
      <SidebarRail className="w-2 group-data-[side=left]:right-0 after:start-auto after:end-0 ltr:translate-x-0" />
    </SidebarRoot>
  );
}

// switcherTrigger is the look of a menu at the head of the sidebar that
// changes what the pages under it are of.
export const switcherTrigger = "flex h-12 w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm outline-sidebar-ring transition-colors focus-visible:outline-2 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0";

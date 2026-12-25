import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { createContext, Fragment, useContext } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "./ui/breadcrumb";

export interface Crumb {
  label: string;
  // to makes it a link; without it, it is only named, such as a group.
  to?: string;
  // wide leaves it out on a narrow window.
  wide?: boolean;
}

// CrumbsPlace is where in the top bar the shell has room for the crumbs.
export const CrumbsPlace = createContext<HTMLElement | null>(null);

// Crumbs names where a page is, from the outside in, the last being the page
// itself. It stands in the top bar, so that every page's title is at the same
// height. A phone has room for the way back alone, when there is one, over the
// title.
export function Crumbs({ items, back }: { items: Crumb[]; back?: { label: string; to: string } }) {
  const { t } = useTranslation();
  const place = useContext(CrumbsPlace);
  const page = items.at(-1);
  if (!page) return null;
  return (
    <>
      {back && (
        <Link to={back.to as "/"} className="mb-2 flex min-w-0 items-center gap-0.5 rounded-md text-sm text-muted-foreground outline-ring hover:text-foreground focus-visible:outline-2 md:hidden">
          <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{back.label}</span>
        </Link>
      )}
      {place &&
        createPortal(
          <Breadcrumb aria-label={t("nav.breadcrumb")} className="hidden min-w-0 md:block">
            <BreadcrumbList className="flex-nowrap whitespace-nowrap">
              {items.slice(0, -1).map((c, i) => (
                <Fragment key={i}>
                  <BreadcrumbItem className={cn("min-w-0", c.wide && "hidden lg:inline-flex")}>{c.to ? <BreadcrumbLink render={<Link to={c.to as "/"} />}>{c.label}</BreadcrumbLink> : <span className="truncate">{c.label}</span>}</BreadcrumbItem>
                  <BreadcrumbSeparator className={cn(c.wide && "hidden lg:block")} />
                </Fragment>
              ))}
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">{page.label}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>,
          place,
        )}
    </>
  );
}

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { DocumentTitle } from "./console";
import { ErrorAlert } from "./error-alert";
import { PageHeader } from "./page-header";
import { Skeleton } from "./ui/skeleton";

// DetailHeader heads the page of one thing, in one card: its icon or mark
// beside its name, its state and what can be done with it, and under a
// hairline what is known of it. title names the browser's tab, if not name;
// tint colors the tile of what has a color of its own, an application; avatar
// stands there instead of a tile. description goes on the line of the state,
// about under it as a paragraph, and note at the foot of the card.
export function DetailHeader({ name, title = name, icon: Icon, mark, avatar, tint, description, about, status, actions, label, facts, note, className, nameClassName, factsClassName }: { name: string; title?: string; icon?: LucideIcon; mark?: ReactNode; avatar?: ReactNode; tint?: string; description?: ReactNode; about?: ReactNode; status?: ReactNode; actions?: ReactNode; label: string; facts: [label: string, value: ReactNode][]; note?: ReactNode; className?: string; nameClassName?: string; factsClassName?: string }) {
  return (
    <section className={cn("mb-5 overflow-hidden rounded-xl border bg-card", className)}>
      <DocumentTitle>{title}</DocumentTitle>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-4">
          {avatar ?? (
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl text-lg font-medium", tint ?? "bg-muted text-muted-foreground")} aria-hidden="true">
              {mark ?? (Icon && <Icon className="size-6 stroke-[1.5]" />)}
            </span>
          )}
          <div className="min-w-0">
            <h1 className={cn("text-title break-words", nameClassName)}>{name}</h1>
            {(status || description) && (
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                {status}
                {description}
              </div>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {about && <p className="-mt-1 max-w-3xl px-4 pb-4 text-sm text-pretty text-muted-foreground sm:px-5">{about}</p>}
      <dl aria-label={label} className={cn("grid gap-x-8 gap-y-3 border-t px-4 py-4 text-sm sm:grid-cols-2 sm:gap-y-4 sm:px-5 lg:grid-cols-3", factsClassName)}>
        {facts.map(([label, value]) => (
          <div key={label} className="flex min-w-0 gap-1 sm:flex-col sm:gap-0.5">
            <dt className="shrink-0 text-xs leading-5 text-muted-foreground max-sm:w-24">{label}</dt>
            <dd className="min-w-0 break-words">{value || <span className="text-muted-foreground">—</span>}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="flex flex-wrap gap-x-4 border-t px-4 py-2.5 text-xs text-muted-foreground sm:px-5">{note}</p>}
    </section>
  );
}

// DetailHeaderSkeleton is the head of a page whose writing is on its way. Its
// name, when the address has it, is the page's heading meanwhile.
export function DetailHeaderSkeleton({ name, className }: { name?: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cn("mb-5 overflow-hidden rounded-xl border bg-card", className)} role="status">
      <h1 className="sr-only">{name || t("common.loading")}</h1>
      <div className="flex items-center gap-4 p-4 sm:px-5">
        <Skeleton className="size-12 rounded-xl" />
        <Skeleton className="h-7 w-48" />
      </div>
      <div className="grid gap-x-8 gap-y-4 border-t px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-3/4" />
        ))}
      </div>
    </div>
  );
}

// DetailError stands there when the thing cannot be read: what the address
// calls it, as the page's heading, and why.
export function DetailError({ name, error }: { name: string; error: Error | string }) {
  return (
    <>
      <PageHeader title={name} />
      <ErrorAlert error={error} />
    </>
  );
}

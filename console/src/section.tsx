import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { Skeleton } from "./ui/skeleton";

// The console's layout rules, so that every page is built of the same
// blocks:
//
//   - a Section is what is known of a thing, or a list: a white card, a title
//     in text-section with an optional note under it and an action at its
//     right, and under a hairline the content;
//   - a Section whose content is a table or a List is flush: it runs to the
//     card's edges, its first and last columns on the same gutter;
//   - settings are FormSections in Settings, one card with a rule between
//     them, each with what it is at the left and its fields at the right;
//   - headline numbers are Figures, one card in columns;
//   - blocks are 20px apart (gap-5); in a row of charts side by side (a
//     .paired grid) each note takes two lines, so the plots start at the same
//     height.

// Settings is a card of FormSections and Rows, with a rule between them.
// Where it is narrow, beside a list say, each stands in one column.
export function Settings({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("@container/settings divide-y overflow-hidden rounded-xl border bg-card", className)}>{children}</div>;
}

// Row is a setting: its name and what it means, with anything to choose
// from under them, beside its content.
export function Row({ title, description, aside, children }: { title: string; description?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid min-w-0 grid-cols-1 gap-x-12 gap-y-4 px-4 pt-3 pb-5 sm:px-5 @3xl/settings:grid-cols-[minmax(0,17rem)_minmax(0,36rem)] @3xl/settings:py-6">
      <div className="min-w-0">
        <h2 className="text-section">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{description}</p>}
        {aside}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

// Section is a block of a page: a card with a title, an optional note and
// action, and its content. Charts in it draw their gaps in the card's color.
export function Section({ title, description, action, children, className, id, flush }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string; flush?: boolean }) {
  return (
    <section id={id} aria-label={typeof title === "string" ? title : undefined} className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card [--chart-surface:var(--card)]", className)}>
      {/* A title alone sits on its action's middle; with a note it lines up
          with the action's top, the note under it. */}
      <div className={cn("flex flex-col gap-3 px-4 py-3 sm:min-h-12 sm:flex-row sm:justify-between sm:px-5", description ? "sm:items-start" : "sm:items-center sm:py-2")}>
        <div className="min-w-0">
          <h2 className="text-section">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-pretty text-muted-foreground in-[.paired]:lg:min-h-10">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2 [&>[data-variant=ghost]:last-child]:-mr-2.5">{action}</div>}
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col gap-4 border-t", !flush && "p-4 sm:p-5")}>{children}</div>
    </section>
  );
}

// List is the rows of a flush Section that need no columns: ListItems, or a
// line that says there are none, or placeholders while they load.
export function List({ children, loading, empty, className }: { children?: ReactNode; loading?: boolean; empty?: ReactNode; className?: string }) {
  const { t } = useTranslation();
  if (loading) {
    return (
      <div className="flex flex-col gap-3 px-4 py-4 sm:px-5" role="status" aria-label={t("common.loading")}>
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  }
  if (empty) return <p className="flex items-center gap-2.5 px-4 py-4 text-sm text-pretty text-muted-foreground sm:px-5 [&_svg]:size-4.5 [&_svg]:shrink-0">{empty}</p>;
  return <ul className={cn("divide-y", className)}>{children}</ul>;
}

// ListItem is a row of a List.
export function ListItem({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn("flex min-h-12 min-w-0 items-center justify-between gap-3 px-4 py-2 text-sm sm:px-5", className)}>{children}</li>;
}

// Figure is a headline number, one column of a Figures card: its name, the
// number in tabular figures and a line under it, kept even when empty so that
// every figure is the same height. An alert colors the number.
export function Figure({ label, value, sub, tone, loading, icon: Icon }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "alert"; loading?: boolean; icon?: LucideIcon }) {
  return (
    <div className="flex min-w-0 flex-col bg-card px-4 py-3.5 sm:px-5">
      <FigureLabel icon={Icon} tone={tone}>{label}</FigureLabel>
      {loading ? <Skeleton className="mt-1.5 mb-0.5 h-7 w-24" /> : <FigureValue value={value} tone={tone} className="mt-0.5" />}
      <span className="mt-0.5 line-clamp-2 min-h-4.5 text-xs text-muted-foreground tabular-nums">{sub ?? "\u00a0"}</span>
    </div>
  );
}

// FigureLabel names a figure, its icon in a tile of the theme color, or of the
// alert's.
export function FigureLabel({ icon: Icon, tone, children }: { icon?: LucideIcon; tone?: "alert"; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 text-sm text-muted-foreground">
      {Icon && (
        <span className={cn("grid size-6 shrink-0 place-items-center rounded-md", tone === "alert" ? "bg-destructive/10 text-destructive" : "bg-brand-wash text-brand-ink")} aria-hidden="true">
          <Icon className="size-3.5" />
        </span>
      )}
      <span className="line-clamp-2">{children}</span>
    </span>
  );
}

// FigureValue is the number of a figure, which rises as it changes.
export function FigureValue({ value, tone, className }: { value: ReactNode; tone?: "alert"; className?: string }) {
  return (
    <span key={typeof value === "string" || typeof value === "number" ? value : undefined} className={cn("animate-[console-rise_180ms_var(--ease-out-quint)_backwards] truncate text-[1.375rem] leading-8 font-semibold tabular-nums sm:text-2xl sm:leading-9", tone === "alert" && "text-destructive", className)}>
      {value}
    </span>
  );
}

// Figures is a card of headline numbers side by side, a hairline between
// them: two to a row where the page is narrow, and all of them, four or
// fewer, where each still has room for its number.
export function Figures({ children, className, columns = 4 }: { children: ReactNode; className?: string; columns?: 3 | 4 }) {
  return (
    <div className={cn("@container/figures overflow-hidden rounded-xl border", className)}>
      <div className={cn("grid grid-cols-2 gap-px bg-border [&>:last-child:nth-child(odd)]:col-span-2", columns === 3 ? "@2xl/figures:grid-cols-3 @2xl/figures:[&>:last-child:nth-child(odd)]:col-span-1" : "@min-[52rem]/figures:auto-cols-fr @min-[52rem]/figures:grid-flow-col @min-[52rem]/figures:grid-cols-none @min-[52rem]/figures:[&>:last-child:nth-child(odd)]:col-span-1")}>{children}</div>
    </div>
  );
}

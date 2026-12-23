import { CircleCheck, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";

import { useProduct } from "./console";
import { ErrorAlert } from "./error-alert";
import { List, ListItem, Section } from "./section";

// The parts of an overview, the same in every console: a PageHeader whose
// description is Counts, then in two columns (overviewColumns) what needs
// doing and the product's own list, and beside them a card with the product's
// drawing and a few facts.

// overviewColumns sets the blocks of an overview: the wide column and, where
// there is room, a narrow one beside it. Each child is a column.
export const overviewColumns = "grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] [&>*]:flex [&>*]:min-w-0 [&>*]:flex-col [&>*]:gap-5";

// moreLink is the look of a link that leads on, in the brand's ink.
export const moreLink = "shrink-0 rounded-sm text-sm text-brand-ink underline-offset-4 outline-ring hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";

// Counts is the page's figures in one line, under its title. It keeps the
// line's height while they load.
export function Counts({ children }: { children: ReactNode }) {
  return <dl className="flex min-h-5.75 flex-wrap gap-y-1 [&>div:not(:last-child)]:after:mx-3 [&>div:not(:last-child)]:after:text-border [&>div:not(:last-child)]:after:content-['|'] max-sm:[&>div]:after:hidden max-sm:gap-x-4">{children}</dl>;
}

// Count is one figure of Counts, with an optional note after it.
export function Count({ label, note, tone, children }: { label: string; note?: ReactNode; tone?: "warn" | "bad"; children: ReactNode }) {
  return (
    <div className="flex items-baseline">
      <dt>{label}</dt>
      <dd className={cn("ml-1.5 font-semibold text-foreground tabular-nums", tone === "warn" && "text-warning", tone === "bad" && "text-destructive")}>{children}</dd>
      {note && <dd className="ml-1.5 text-xs">{note}</dd>}
    </div>
  );
}

// Todos is the card of what needs doing: Todo rows, or done, a line that says
// all is well, when count is 0.
export function Todos({ title, count, done, loading, error, action, children }: { title: string; count: number; done: string; loading?: boolean; error?: Error | null; action?: ReactNode; children: ReactNode }) {
  return (
    <Section flush title={title} action={action}>
      <ErrorAlert error={error} className="m-4 w-auto sm:m-5" />
      {(!error || count > 0) && (
        <List className="@container/todos" loading={loading} empty={count === 0 && <><CircleCheck className="text-success" aria-hidden="true" />{done}</>}>
          {children}
        </List>
      )}
    </Section>
  );
}

// Todo is something that needs doing: what it is about, what is wrong as
// children, and in action the link to where it is put right.
export function Todo({ icon, title, tone = "warn", action, children }: { icon?: ReactNode; title: ReactNode; tone?: "warn" | "bad"; action?: ReactNode; children: ReactNode }) {
  return (
    <ListItem className="min-h-15 gap-y-1 @max-md/todos:flex-wrap">
      <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4", tone === "bad" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning")}>
        {icon ?? <TriangleAlert />}
      </span>
      <div className="min-w-0 flex-1 leading-snug @max-md/todos:basis-3/4">
        <p className="truncate font-medium">{title}</p>
        <p className="text-xs text-pretty text-muted-foreground">{children}</p>
      </div>
      {action && <div className="flex shrink-0 @max-md/todos:w-full @max-md/todos:pl-11">{action}</div>}
    </ListItem>
  );
}

// Picture is the product's drawing, small and whole. It says nothing that the
// page does not.
export function Picture({ className }: { className?: string }) {
  return <img src={useProduct().cover} alt="" width={640} height={480} className={cn("picture w-28 shrink-0", className)} />;
}

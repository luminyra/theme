import type { ReactNode } from "react";
import { cn } from "cn";

import { CopyButton } from "./copy-button";

// Fact is a label and its value.
export type Fact = [label: ReactNode, value: ReactNode];

// Facts lists what is known of one thing: a label and its value to a row, the
// values beside the labels or, with align "end", at the far edge. A fact that
// is false is left out.
export function Facts({ items, align = "start" }: { items: (Fact | false)[]; align?: "start" | "end" }) {
  return (
    <dl className="flex flex-col divide-y">
      {items.filter((f) => f !== false).map(([label, value], i) => (
        <div key={i} className={cn("min-h-11 items-center gap-x-6 py-2 text-sm first:pt-0 last:pb-0", align === "end" ? "flex flex-wrap justify-between gap-y-1" : "grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[9rem_minmax(0,1fr)]")}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={cn("min-w-0 break-words", align === "end" && "ml-auto text-right")}>{value || <span className="text-muted-foreground">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

// Copyable is a value that is copied more than read: an ID or a URL.
export function Copyable({ value }: { value: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2">
      <code className="min-w-0 truncate font-mono text-[13px]">{value}</code>
      <CopyButton value={value} compact />
    </span>
  );
}

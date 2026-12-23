import { ChevronRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "cn";

import { EmptyState } from "../empty-state";

export interface RankedItem {
  key: string;
  label: ReactNode;
  // name is the label in words, where label is more than that.
  name: string;
  icon?: ReactNode;
  value: number;
  // note is said under the label, such as a second measure.
  note?: ReactNode;
  // color marks what the item is where another chart does the same.
  color?: string;
  onOpen?: () => void;
}

// BarList ranks things by one measure: a bar each, as long as its share of the
// longest, with its value and its share of all beside it. An item that opens
// is a button to what it is made of. empty stands in when nothing has a value.
export function BarList({ items, format, total = items.reduce((n, i) => n + i.value, 0), label, empty }: { items: RankedItem[]; format: (v: number) => string; total?: number; label: string; empty?: ReactNode }) {
  const max = Math.max(0, ...items.map((i) => i.value));
  if (max === 0 && empty) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul aria-label={label} className="flex flex-col gap-1">
      {items.map((i) => {
        const Row = i.onOpen ? "button" : "div";
        return (
          <li key={i.key}>
            <Row
              {...(i.onOpen && { type: "button" as const, onClick: i.onOpen })}
              className={cn("group/bar -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm outline-none", i.onOpen && "hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50")}
            >
              {i.icon}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-medium">{i.label}</span>
                  <span className="shrink-0 tabular-nums">
                    {format(i.value)}
                    <span className="ml-2 inline-block w-9 text-right text-xs text-muted-foreground">{total ? `${Math.round((i.value / total) * 100)}%` : ""}</span>
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className="block h-full w-(--part) rounded-full bg-(--bar)" style={{ "--bar": i.color ?? "var(--chart-solo)", "--part": `${max ? (i.value / max) * 100 : 0}%` } as CSSProperties} />
                </span>
                {i.note && <span className="mt-1 block truncate text-xs text-muted-foreground">{i.note}</span>}
              </span>
              {i.onOpen && <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-50 group-hover/bar:opacity-100" aria-hidden="true" />}
            </Row>
          </li>
        );
      })}
    </ul>
  );
}

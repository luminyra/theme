import type { CSSProperties, ReactNode } from "react";

import { EntityIcon, type EntityKind } from "./entity-icon";

const boxes = [2, 3, 2, 3];
const box = 40;
const gap = 12;
const height = 3 * box + 2 * gap;
const middle = (n: number, i: number) => (height - n * box - (n - 1) * gap) / 2 + i * (box + gap) + box / 2;

// FlowEmpty stands where a flow graph will be: its columns, with blank nodes
// of the kind each holds, joined as they are going to be, in outline.
// children says what is missing and action is the next step to it.
export function FlowEmpty({ columns, children, action }: { columns: { title: string; kind: EntityKind }[]; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-6 px-4 py-6 sm:px-5">
      <div className="flex w-full max-w-3xl" aria-hidden="true">
        {columns.map((c, i) => {
          const n = boxes[i % boxes.length];
          const before = boxes[(i - 1) % boxes.length];
          return (
            <div key={c.title} className={i ? "flex min-w-0 flex-[1.5]" : "flex min-w-0 flex-1"}>
              {i > 0 && (
                <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="mt-6 h-(--h) min-w-3 flex-[0.5]" style={{ "--h": `${height}px` } as CSSProperties} fill="none">
                  {Array.from({ length: Math.max(n, before) }, (_, k) => {
                    const a = middle(before, Math.min(k, before - 1));
                    const b = middle(n, Math.min(k, n - 1));
                    return <path key={k} d={`M0,${a}C50,${a} 50,${b} 100,${b}`} stroke="var(--chart-other)" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />;
                  })}
                </svg>
              )}
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="h-6 truncate text-xs text-muted-foreground">{c.title}</span>
                <div className="flex h-(--h) flex-col justify-center gap-3" style={{ "--h": `${height}px` } as CSSProperties}>
                  {Array.from({ length: n }, (_, k) => (
                    <span key={k} className="flex h-10 items-center gap-2 rounded-lg border border-dashed px-1.5 text-muted-foreground">
                      <EntityIcon kind={c.kind} />
                      <span className="h-1.5 w-1/2 rounded-full bg-muted max-sm:hidden" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="max-w-xl text-center text-sm text-pretty text-muted-foreground">{children}</p>
      {action && <div className="flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

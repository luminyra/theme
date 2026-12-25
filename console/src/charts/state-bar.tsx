import { CircleAlert, CircleCheck, CircleSlash, Clock, Hourglass, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "cn";

export type StateTone = "ok" | "warn" | "bad" | "off" | "info";

export interface StatePart {
  key: string;
  label: string;
  count: number;
  tone: StateTone;
  icon?: LucideIcon;
  onOpen?: () => void;
}

const looks: Record<StateTone, { icon: LucideIcon; color: string; text: string }> = {
  ok: { icon: CircleCheck, color: "var(--success)", text: "text-success" },
  warn: { icon: Clock, color: "var(--warning)", text: "text-warning" },
  bad: { icon: CircleAlert, color: "var(--destructive)", text: "text-destructive" },
  off: { icon: CircleSlash, color: "var(--chart-other)", text: "text-muted-foreground" },
  info: { icon: Hourglass, color: "var(--info)", text: "text-info" },
};

// StateBar is how many of some things are in each state: one bar in parts, and
// under it each state that has any with its icon, its name and its count,
// pressed to see which they are.
export function StateBar({ parts, label, children }: { parts: StatePart[]; label: string; children?: ReactNode }) {
  const total = parts.reduce((n, p) => n + p.count, 0);
  return (
    <div className="flex flex-col gap-2.5">
      {children}
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        {parts.filter((p) => p.count > 0).map((p) => (
          <span key={p.key} className="h-full w-(--part) bg-(--state) first:rounded-l-full last:rounded-r-full" style={{ "--state": looks[p.tone].color, "--part": `${(p.count / total) * 100}%` } as CSSProperties} />
        ))}
      </div>
      <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {(total ? parts.filter((p) => p.count > 0) : parts.slice(0, 1)).map((p) => {
          const { icon, text } = looks[p.tone];
          const Icon = p.icon ?? icon;
          const Part = p.onOpen && p.count > 0 ? "button" : "span";
          return (
            <li key={p.key}>
              <Part {...(Part === "button" && { type: "button" as const, onClick: p.onOpen })} className={cn("inline-flex items-center gap-1.5 rounded-sm outline-ring", Part === "button" && "hover:underline focus-visible:outline-2 focus-visible:outline-offset-2", p.count === 0 && "text-muted-foreground")}>
                <Icon className={cn("size-4", p.count > 0 ? text : "text-muted-foreground")} aria-hidden="true" />
                {p.label}
                <span className="font-medium tabular-nums">{p.count}</span>
              </Part>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

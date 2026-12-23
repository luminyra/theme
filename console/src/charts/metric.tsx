import { ArrowDownRight, ArrowUpRight, type LucideIcon, Minus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { FigureValue } from "../section";
import { Skeleton } from "../ui/skeleton";
import { Sparkline } from "./sparkline";

export interface MetricChange {
  // now and before are the figure in this range and in the one before it,
  // as long as this one.
  now: number;
  before: number | undefined;
  // good is the way that is an improvement; "none" for a figure that may go
  // either way, such as how much is asked.
  good: "up" | "down" | "none";
  days: number;
  // points says the figure is a share, whose change is in points.
  points?: boolean;
}

// Metric is a headline number with how it went, a column of a Figures card:
// what it is, the number, the change from the range before and the trend.
// Pointing at the trend reads it day by day.
export function Metric({ label, value, icon: Icon, tone, change, trend, loading }: { label: string; value: ReactNode; icon: LucideIcon; tone?: "alert"; change?: MetricChange; trend?: { values: number[]; label: (i: number) => string }; loading?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  return (
    <div className="flex min-w-0 flex-col bg-card px-4 pt-3.5 pb-3 sm:px-5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className={cn("size-4 shrink-0", tone === "alert" ? "text-destructive" : "text-brand-ink")} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </span>
      {loading ? <Skeleton className="mt-1.5 mb-1 h-8 w-24" /> : <FigureValue value={value} tone={tone} className="mt-0.5 sm:text-[1.75rem] sm:leading-10" />}
      <span className="mt-0.5 flex min-h-4.5 items-center gap-1 text-xs whitespace-nowrap text-muted-foreground tabular-nums">{at !== null && trend ? <span className="truncate">{trend.label(at)}</span> : !loading && change ? <Change {...change} /> : null}</span>
      {(trend || loading) && (
        <div
          className="mt-2 touch-pan-y"
          onPointerMove={(e) => {
            if (!trend || trend.values.length < 2) return;
            const r = e.currentTarget.getBoundingClientRect();
            setAt(Math.max(0, Math.min(trend.values.length - 1, Math.round(((e.clientX - r.left) / r.width) * (trend.values.length - 1)))));
          }}
          onPointerLeave={() => setAt(null)}
        >
          <Sparkline values={trend?.values ?? []} at={at} color={tone === "alert" ? "var(--destructive)" : undefined} />
        </div>
      )}
    </div>
  );
}

// Change is how far a figure moved, by an arrow and a word as well as a color.
function Change({ now, before, good, days, points }: MetricChange) {
  const { t } = useTranslation();
  if (before === undefined || (!points && before === 0)) return <span className="truncate">{t("charts.noBefore")}</span>;
  const by = points ? (now - before) * 100 : ((now - before) / before) * 100;
  const size = Math.abs(by);
  const text = `${size >= 10 || size === 0 ? Math.round(size) : size.toFixed(1)}${points ? " pp" : "%"}`;
  const flat = size < 0.05;
  const Arrow = flat ? Minus : by > 0 ? ArrowUpRight : ArrowDownRight;
  // A move too small to act on is told, not judged.
  const small = size < (points ? 0.5 : 3);
  const better = good === "none" || small ? undefined : by > 0 === (good === "up");
  return (
    <>
      <span className={cn("inline-flex items-center gap-0.5 font-medium", better === undefined ? "text-foreground" : better ? "text-success" : "text-destructive")}>
        <Arrow className="size-3.5" aria-hidden="true" />
        <span aria-hidden="true">{text}</span>
        <span className="sr-only">{flat ? t("charts.same") : t(by > 0 ? "charts.up" : "charts.down", { value: text })}</span>
      </span>
      <span className="truncate">{t("charts.before", { count: days })}</span>
    </>
  );
}

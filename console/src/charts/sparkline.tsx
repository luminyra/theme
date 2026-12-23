import { cn } from "cn";

// Sparkline is a small trend without axes: a line, a wash under it and a dot
// at its end, for a figure or a table cell. It fills the width it is given and
// says nothing by itself: the number beside it does. at marks a point that is
// pointed at.
export function Sparkline({ values, at, color = "var(--chart-solo)", height = 36, className }: { values: number[]; at?: number | null; color?: string; height?: number; className?: string }) {
  const max = Math.max(0, ...values);
  // No trend is a flat line of the same size, not a dash.
  if (values.length < 2 || max === 0) return <span aria-hidden="true" className={cn("flex w-full items-end", className)} style={{ height }}><span className="mb-1 h-px w-full bg-border" /></span>;
  const pad = 4;
  const x = (i: number) => (i / (values.length - 1)) * 100;
  const y = (v: number) => pad + (1 - v / max) * (height - 2 * pad);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const dot = at ?? values.length - 1;
  return (
    <span aria-hidden="true" className={cn("relative block w-full", className)} style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
        <polygon points={`0,${height - pad} ${points} 100,${height - pad}`} fill={color} opacity="0.1" />
        <polyline points={points} stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute size-2 -translate-1/2 rounded-full ring-2 ring-card" style={{ left: `${x(dot)}%`, top: y(values[dot]), backgroundColor: color }} />
    </span>
  );
}

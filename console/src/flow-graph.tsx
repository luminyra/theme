import { ChevronDown, ChevronsDownUp, ChevronsUpDown, CircleSlash, Search, SearchX, TriangleAlert, X } from "lucide-react";
import { type CSSProperties, Fragment, type KeyboardEvent, type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { EmptyState } from "./empty-state";
import { type Band, chain, fold, type GraphLink, type GraphNode, inTwo, layout, pieces, scaleOf, share } from "./lib/flow-graph";
import { Segmented } from "./segmented";
import { Button } from "./ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./ui/input-group";
import { Popover, PopoverContent, PopoverTitle } from "./ui/popover";

// A state of a node or a band. "ok" is drawn as nothing in particular: what
// stands out is what needs a look.
export type FlowTone = "ok" | "warn" | "bad" | "off";

export interface FlowNode extends GraphNode {
  // sub is a second line, such as a path or how much passes.
  sub?: string;
  // icon is an EntityIcon.
  icon: ReactNode;
  tone?: FlowTone;
  // state says in words what tone says in color; any tone but "ok" needs one.
  state?: string;
  // value stands at the node's right edge: a figure, or marks of its own.
  value?: ReactNode;
  // keywords are more words a search finds the node by.
  keywords?: string;
}

export interface FlowLink extends GraphLink {
  tone?: FlowTone;
  // color is a chart color that tells ways apart, such as one for a cluster.
  color?: string;
  // dashed is a way taken only on a condition.
  dashed?: boolean;
  // mark is a word or two on the band, such as its share.
  mark?: string;
  // tip is what the band says when it is pointed at. The table says it too.
  tip?: ReactNode;
}

export interface FlowColumn {
  title: string;
  // share is how wide the column's nodes are beside the others', 1 if not said.
  share?: number;
}

export interface FlowGroup {
  label: string;
  sub?: string;
  icon: ReactNode;
}

export interface FlowFilter {
  id: string;
  label: string;
  icon?: ReactNode;
  test: (node: FlowNode) => boolean;
}

const nodeHeight = 46;
// A second line of a name makes its node taller by one.
const lineHeight = 16;
const headingHeight = 26;
const gap = 10;
// A group folds when its column would run longer than this.
const long = 14;
// Narrower than this there is no room for bands, and the table stands in.
// So it does where the names would not fit on two lines each.
const narrow = (columns: number) => Math.min(600, columns * 150 + (columns - 1) * 36);
const leastBetween = 36;
// A name longer than this may be cut rather than have all others give way.
const longest = 200;
// The size of all text in the drawing, names and what is small alike.
const textSize = 13;
// What stands in a node beside its name, with the space before it.
const edges = 18;
const iconRoom = 36;
const stateRoom = 24;

// together is the state of several things in one place: what is wrong with any,
// and off when all are.
const together = (xs: (FlowTone | undefined)[]): FlowTone => (xs.includes("bad") ? "bad" : xs.includes("warn") ? "warn" : xs.every((x) => x === "off") ? "off" : "ok");

// useWidth follows an element's width.
function useWidth(): [(el: HTMLElement | null) => void, number] {
  const [width, setWidth] = useState(0);
  const watching = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    watching.current?.disconnect();
    if (!el) return;
    watching.current = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    watching.current.observe(el);
  }, []);
  return [ref, width];
}

// useTextWidth measures text as the page's font draws it, again once the font
// has arrived.
function useTextWidth(): (text: string, weight: number) => number {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    void document.fonts.ready.then(() => on && setReady(true));
    return () => void (on = false);
  }, []);
  return useMemo(() => {
    const pen = document.createElement("canvas").getContext("2d");
    const family = getComputedStyle(document.body).fontFamily;
    const known = new Map<string, number>();
    return (text, weight) => {
      const key = `${weight} ${text}`;
      let w = known.get(key);
      if (w === undefined) {
        if (pen) pen.font = `${weight} ${textSize}px ${family}`;
        // A little over, for what the page rounds up.
        known.set(key, (w = Math.ceil(pen?.measureText(text).width ?? text.length * textSize * 0.6) + 1));
      }
      return w;
    };
    // ready is what makes it measure again.
  }, [ready]);
}

// FlowGraph draws what leads where: columns of nodes from left to right and
// bands between them, as wide as what goes that way. Pointing at a node or a
// band, or moving to it by the keyboard, lights its whole way and dims the
// rest; pressing a node keeps it lit and opens what detail says of it. A search
// or a filter leaves the ways of what it finds. Long groups are folded into a
// node each. table is the same as rows, for a narrow page and for who prefers
// it, and is given the nodes a search left.
//
// A column is as wide as its names need. Where there is not the room, they take
// two lines, and where that is not enough either, the table stands in.
//
// The nodes of a column are drawn in the order given.
export function FlowGraph({
  label,
  columns,
  nodes,
  links,
  groups = {},
  filters = [],
  search,
  matches,
  detail,
  table,
  legend,
  initial = "graph",
  toolbar = true,
}: {
  label: string;
  columns: FlowColumn[];
  nodes: FlowNode[];
  links: FlowLink[];
  groups?: Record<string, FlowGroup>;
  filters?: FlowFilter[];
  // search is what the search box asks for.
  search?: string;
  // matches says which nodes a search means, where words are not enough, with
  // a note on it that stands over the graph.
  matches?: (query: string) => { test: (node: FlowNode) => boolean; note?: ReactNode } | undefined;
  detail?: (node: FlowNode, close: () => void) => ReactNode;
  table: (kept: Set<string>) => ReactNode;
  legend?: ReactNode;
  initial?: "graph" | "table";
  toolbar?: boolean;
}) {
  const { t } = useTranslation();
  const [box, width] = useWidth();
  const [view, setView] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [hot, setHot] = useState<string[] | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; band: Band<FlowLink> } | null>(null);
  const [stop, setStop] = useState<string | null>(null);
  const els = useRef(new Map<string, HTMLButtonElement>());
  const hintId = useId();

  const q = query.trim().toLowerCase();
  const active = filters.find((f) => f.id === filter);
  const meant = useMemo(() => (q ? matches?.(query.trim()) : undefined), [q, query, matches]);
  const kept = useMemo(() => {
    let on = new Set(nodes.map((n) => n.id));
    const keep = (test: (n: FlowNode) => boolean) => {
      on = chain(nodes.filter((n) => on.has(n.id) && test(n)).map((n) => n.id), links.filter((l) => on.has(l.from) && on.has(l.to)));
    };
    if (active) keep(active.test);
    if (q) keep(meant?.test ?? ((n) => `${n.label} ${n.sub ?? ""} ${n.keywords ?? ""}`.toLowerCase().includes(q)));
    return on;
  }, [nodes, links, active, q, meant]);

  // What a search leaves is shown in full, unless it left a great deal.
  const shown = useMemo(() => {
    const left = nodes.filter((n) => kept.has(n.id));
    const leftLinks = links.filter((l) => kept.has(l.from) && kept.has(l.to));
    const counts = new Map<number, number>();
    for (const n of left) counts.set(n.column, (counts.get(n.column) ?? 0) + 1);
    const sizes = new Map<string, number>();
    for (const n of left) if (n.group) sizes.set(n.group, (sizes.get(n.group) ?? 0) + 1);
    const foldable = new Set(left.filter((n) => n.group && groups[n.group] && sizes.get(n.group)! > 2 && counts.get(n.column)! > long).map((n) => n.group!));
    const f = fold(
      left,
      leftLinks,
      (g) => foldable.has(g) && !open.has(g),
      (g, ms): FlowNode => ({
        id: `group:${g}`,
        column: ms[0].column,
        label: groups[g].label,
        sub: groups[g].sub,
        icon: groups[g].icon,
        tone: together(ms.map((m) => m.tone)),
        state: ms.find((m) => m.tone === together(ms.map((x) => x.tone)))?.state,
        group: g,
      }),
      (a, b) => ({ tone: together([a.tone, b.tone]), color: a.color === b.color ? a.color : undefined, dashed: a.dashed && b.dashed, mark: undefined, tip: undefined }),
    );
    // An opened group keeps a heading over its members, to close it by.
    const headed: FlowNode[] = [];
    const seen = new Set<string>();
    for (const n of f.nodes) {
      if (n.group && foldable.has(n.group) && open.has(n.group) && !seen.has(n.group)) {
        seen.add(n.group);
        headed.push({ id: `heading:${n.group}`, column: n.column, label: groups[n.group].label, icon: null, group: n.group });
      }
      headed.push(n);
    }
    return { nodes: headed, links: f.links, members: f.members, foldable };
  }, [nodes, links, kept, open, groups]);

  const scale = useMemo(() => scaleOf(links), [links]);
  const heading = (id: string) => id.startsWith("heading:");
  // beside is what stands next to a node's name, but for its icon. Values that
  // are not text are as wide as they were when last drawn.
  const wide = useTextWidth();
  const [drawn, setDrawn] = useState<Record<string, number>>({});
  const beside = (x: FlowNode) => {
    const members = shown.members.get(x.id)?.length;
    const text = typeof x.value === "string" || typeof x.value === "number";
    const value = members ? 28 + wide(String(members), 500) : !x.value ? 0 : text ? wide(String(x.value), 400) : (drawn[x.id] ?? 20);
    return edges + (x.tone && x.tone !== "ok" ? stateRoom : 0) + (value ? value + 8 : 0);
  };
  useLayoutEffect(() => {
    const now: Record<string, number> = {};
    for (const x of shown.nodes) {
      const el = els.current.get(x.id)?.querySelector<HTMLElement>("[data-value]");
      if (el && typeof x.value === "object") now[x.id] = Math.ceil(el.getBoundingClientRect().width);
    }
    if (Object.entries(now).some(([id, w]) => drawn[id] !== w)) setDrawn((was) => ({ ...was, ...now }));
  });
  const nameWidth = (x: FlowNode) => wide(x.label, 500);

  const n = columns.length;
  // needs are what each column wants of the width: its names on two lines, on
  // one, with the icons, and with what is said below them.
  const needs = columns.map((c, i) => {
    const own = shown.nodes.filter((x) => x.column === i && !heading(x.id));
    const most = (of: (x: FlowNode) => number, least = 0) => Math.max(least, ...own.map((x) => Math.min(longest + beside(x), of(x))));
    const icon = own.some((x) => x.icon) ? iconRoom : 0;
    const two = most((x) => beside(x) + inTwo(x.label, (part) => wide(part, 500)), Math.min(longest, wide(`${c.title} ${nodes.length}`, 500)));
    const one = most((x) => beside(x) + nameWidth(x), two);
    return { two, one, icon, all: most((x) => beside(x) + wide((x.tone && x.tone !== "ok" && x.state) || (x.sub ?? ""), 400), one) + icon };
  });
  const least = needs.reduce((sum, c) => sum + c.two, 0);
  // Between them there is room for the longest mark, unless the names would
  // have too little.
  const marks = Math.max(0, ...links.map((b) => (b.mark ? 20 + wide(b.mark, 500) : 0)));
  const between = n < 2 ? 0 : Math.floor(Math.max(leastBetween, Math.min(110, Math.max(width * 0.075, marks), (width - least) / (n - 1))));
  const widths = share(
    width - (n - 1) * between,
    [needs.map((c) => c.two), needs.map((c) => c.one), needs.map((c) => c.one + c.icon), needs.map((c) => c.all)],
    columns.map((c) => c.share ?? 1),
  );
  const xs: { x: number; w: number; icons: boolean }[] = [];
  widths.forEach((w, i) => {
    // Icons stand where they cost no name its line, and in a column of some
    // width, where only its longest names then take two.
    const { two, one, icon } = needs[i];
    xs.push({ x: xs.length ? xs.at(-1)!.x + xs.at(-1)!.w + between : 0, w, icons: w >= one + icon || w >= Math.max(150, two + icon) });
  });
  const wraps = (x: FlowNode) => !heading(x.id) && beside(x) + (xs[x.column].icons && x.icon ? iconRoom : 0) + nameWidth(x) > xs[x.column].w;
  const wrapped = shown.nodes.filter(wraps).map((x) => x.id).join("\n");
  const l = useMemo(() => {
    const tall = new Set(wrapped.split("\n"));
    return layout(shown.nodes, shown.links, { heightOf: (id) => (heading(id) ? headingHeight : tall.has(id) ? nodeHeight + lineHeight : nodeHeight), gap, scale, least: 2 });
  }, [shown, scale, wrapped]);

  const lit = useMemo(() => {
    const at = pinned ? [pinned] : hot;
    if (!at || !shown.nodes.some((x) => at.includes(x.id))) return null;
    // A band has two ends: of what leaves its first, it lights itself alone.
    const [from, to] = at;
    return chain([from], to ? shown.links.filter((b) => b.from !== from || b.to === to) : shown.links);
  }, [pinned, hot, shown]);
  const litBand = (b: FlowLink) => !lit || (lit.has(b.from) && lit.has(b.to));

  const first = shown.nodes[0]?.id;
  const tab = stop && shown.nodes.some((x) => x.id === stop) ? stop : first;
  const toggle = (g: string, on: boolean) => {
    setPinned(null);
    setHot(null);
    setOpen((was) => {
      const next = new Set(was);
      if (on) next.add(g);
      else next.delete(g);
      return next;
    });
    setStop(on ? `heading:${g}` : `group:${g}`);
    // The focus stays with the group as its node and its heading trade places.
    requestAnimationFrame(() => els.current.get(on ? `heading:${g}` : `group:${g}`)?.focus());
  };
  const press = (x: FlowNode) => {
    if (heading(x.id)) toggle(x.group!, false);
    else if (shown.members.has(x.id)) toggle(x.group!, true);
    else setPinned((was) => (was === x.id ? null : x.id));
  };
  const go = (id: string | undefined) => {
    if (!id) return;
    setStop(id);
    els.current.get(id)?.focus();
  };
  const onKey = (e: KeyboardEvent, x: FlowNode) => {
    const y = (id: string) => l.at.get(id)!.y;
    const inColumn = shown.nodes.filter((o) => o.column === x.column).sort((a, b) => y(a.id) - y(b.id));
    const i = inColumn.findIndex((o) => o.id === x.id);
    const near = (ids: string[]) => ids.sort((a, b) => Math.abs(y(a) - y(x.id)) - Math.abs(y(b) - y(x.id)))[0];
    const to: Record<string, () => string | undefined> = {
      ArrowUp: () => inColumn[i - 1]?.id,
      ArrowDown: () => inColumn[i + 1]?.id,
      ArrowRight: () => near(shown.links.filter((b) => b.from === x.id).map((b) => b.to)),
      ArrowLeft: () => near(shown.links.filter((b) => b.to === x.id).map((b) => b.from)),
      Home: () => inColumn[0]?.id,
      End: () => inColumn.at(-1)?.id,
    };
    if (!to[e.key]) return;
    e.preventDefault();
    go(to[e.key]());
  };
  // said is what the lines tell the eye of a node, for who cannot see them.
  const said = (x: FlowNode) => {
    if (heading(x.id)) return t("flow.fold", { name: x.label });
    const names = (ids: string[]) => ids.map((id) => shown.nodes.find((o) => o.id === id)!.label).join(", ");
    const from = shown.links.filter((b) => b.to === x.id).map((b) => b.from);
    const to = shown.links.filter((b) => b.from === x.id).map((b) => b.to);
    return [
      columns[x.column].title,
      x.tone && x.tone !== "ok" && x.sub,
      shown.members.has(x.id) && t("flow.holds", { count: shown.members.get(x.id)!.length }),
      from.length > 0 && t("flow.from", { names: names(from) }),
      to.length > 0 && t("flow.to", { names: names(to) }),
    ].filter(Boolean).map((part) => `; ${part}`).join("");
  };

  useEffect(() => {
    if (pinned && !shown.nodes.some((x) => x.id === pinned)) setPinned(null);
  }, [shown, pinned]);

  const pin = shown.nodes.find((x) => x.id === pinned);
  // Back from rows to a drawing it takes a little more room, so that a page
  // whose scroll bar comes and goes with its height settles on one of them.
  const [tight, setTight] = useState(false);
  const cramped = width > 0 && width < Math.max(narrow(n), least + (n - 1) * leastBetween) + (tight ? 24 : 0);
  if (cramped !== tight) setTight(cramped);
  const asTable = view === "table" || cramped;
  const found = active || q ? kept.size : null;
  const clear = () => {
    setQuery("");
    setFilter(null);
  };

  return (
    <div className="flex min-w-0 flex-col">
      {toolbar && (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-5">
          <InputGroup className="h-9 w-full sm:w-72">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={search ?? t("common.search")} aria-label={search ?? t("common.search")} />
            {query && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label={t("common.clear")} onClick={() => setQuery("")}>
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          {filters.map((f) => {
            const count = nodes.filter(f.test).length;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                disabled={count === 0 && filter !== f.id}
                onClick={() => setFilter(filter === f.id ? null : f.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:text-muted-foreground aria-pressed:border-brand-ink aria-pressed:bg-brand-wash aria-pressed:text-brand-ink [&_svg]:size-4"
              >
                {f.icon}
                {f.label}
                <span className="text-xs tabular-nums">{count}</span>
              </button>
            );
          })}
          <span role="status" className="sr-only">
            {found !== null && t("flow.found", { count: nodes.filter((x) => kept.has(x.id)).length })}
          </span>
          <div className="ml-auto flex items-center gap-2 max-sm:hidden">
            {!asTable && shown.foldable.size > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setOpen(open.size ? new Set() : new Set(shown.foldable))}>
                {open.size ? <ChevronsDownUp /> : <ChevronsUpDown />}
                {t(open.size ? "flow.foldAll" : "flow.openAll")}
              </Button>
            )}
            {/* Where only rows fit there is nothing to choose. */}
            {!cramped && (
              <Segmented
                label={t("flow.view")}
                value={view}
                onChange={setView}
                items={[
                  { value: "graph", label: t("flow.graph") },
                  { value: "table", label: t("flow.table") },
                ]}
              />
            )}
          </div>
        </div>
      )}
      {meant?.note && <div className="border-b bg-brand-wash px-4 py-2.5 text-sm sm:px-5">{meant.note}</div>}
      {/* The room for a drawing is measured apart from what stands in it: the
          margins a table does not have would else make it narrower, and the
          two would trade places without end. */}
      <div ref={box} aria-hidden="true" className="mx-4 sm:mx-5" />
      <div className={cn("min-w-0", !asTable && "mx-4 my-4 sm:mx-5")}>
        {kept.size === 0 ? (
          <div className="flex flex-col items-center pb-8">
            <EmptyState icon={SearchX} className="pb-3">
              {t("flow.none")}
            </EmptyState>
            <Button variant="outline" size="sm" onClick={clear}>
              {t("flow.clear")}
            </Button>
          </div>
        ) : asTable ? (
          table(kept)
        ) : (
          width > 0 && (
            <div>
              <span id={hintId} className="sr-only">
                {t("flow.keys")}
              </span>
              <div className="relative" style={{ width, height: l.height + 30 }} role="group" aria-label={label} aria-describedby={hintId} onPointerLeave={() => (setHot(null), setTip(null))}>
                {columns.map((c, i) => {
                  // A folded node counts for all it stands for.
                  const total = nodes.filter((x) => x.column === i && kept.has(x.id)).length;
                  return (
                    <p key={c.title} className="absolute top-0 truncate text-xs text-muted-foreground" style={{ left: xs[i].x, width: xs[i].w }}>
                      {c.title} <span className="font-medium tabular-nums">{total}</span>
                    </p>
                  );
                })}
                <div className="absolute inset-x-0 top-7.5">
                  <svg width={width} height={l.height} aria-hidden="true" className="absolute inset-0 overflow-visible" fill="none">
                    {l.bands.map((b) => {
                      const from = shown.nodes.find((x) => x.id === b.link.from)!;
                      const to = shown.nodes.find((x) => x.id === b.link.to)!;
                      const x0 = xs[from.column].x + xs[from.column].w;
                      const x1 = xs[to.column].x;
                      const mid = (x0 + x1) / 2;
                      const d = `M${x0},${b.y0}C${mid},${b.y0} ${mid},${b.y1} ${x1},${b.y1}`;
                      const tone = b.link.tone ?? "ok";
                      const color = tone === "bad" ? "var(--destructive)" : tone === "warn" ? "var(--warning)" : tone === "off" ? "var(--chart-other)" : (b.link.color ?? "var(--flow-band)");
                      const dashed = b.link.dashed || tone === "bad" || tone === "off";
                      return (
                        <g key={`${b.link.from}>${b.link.to}`}>
                          {/* A wide way that is dashed keeps its width as a wash under a thin line. */}
                          {dashed && b.width > 4 && <path d={d} stroke={color} strokeWidth={b.width} className="transition-opacity duration-150" opacity={lit ? (litBand(b.link) ? 0.3 : 0.04) : 0.14} />}
                          <path
                            d={d}
                            stroke={color}
                            strokeWidth={dashed ? Math.min(2, b.width) : b.width}
                            strokeDasharray={dashed ? "6 4" : undefined}
                            className="transition-opacity duration-150"
                            opacity={lit ? (litBand(b.link) ? 0.85 : 0.08) : dashed ? 0.7 : b.width > 8 ? 0.35 : 0.55}
                          />
                          {b.link.mark && (
                            <text x={x1 - 8} y={b.y1} dy="0.35em" textAnchor="end" className="fill-foreground stroke-card stroke-[5px] text-xs font-medium [paint-order:stroke] [stroke-linejoin:round]" opacity={lit && !litBand(b.link) ? 0.15 : 1}>
                              {b.link.mark}
                            </text>
                          )}
                          {/* What is pointed at is wider than what is seen. */}
                          <path
                            d={d}
                            stroke="transparent"
                            strokeWidth={Math.max(12, b.width)}
                            className="[pointer-events:stroke]"
                            onPointerMove={(e) => {
                              const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                              setHot([b.link.from, b.link.to]);
                              setTip({ x: e.clientX - r.left, y: e.clientY - r.top, band: b });
                            }}
                            onPointerLeave={() => (setHot(null), setTip(null))}
                          />
                        </g>
                      );
                    })}
                  </svg>
                  {shown.nodes.map((x) => {
                    const p = l.at.get(x.id)!;
                    const members = shown.members.get(x.id);
                    const tone = x.tone ?? "ok";
                    const style: CSSProperties = { left: xs[x.column].x, top: p.y, width: xs[x.column].w, height: p.height };
                    const common = {
                      type: "button" as const,
                      ref: (el: HTMLButtonElement | null) => void (el ? els.current.set(x.id, el) : els.current.delete(x.id)),
                      style,
                      tabIndex: x.id === tab ? 0 : -1,
                      onClick: () => press(x),
                      onKeyDown: (e: KeyboardEvent) => onKey(e, x),
                      onFocus: () => setStop(x.id),
                    };
                    if (heading(x.id))
                      return (
                        <button key={x.id} {...common} aria-expanded={true} className="absolute flex items-center gap-1 rounded-md px-1 text-left text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                          <ChevronDown className="size-3.5 shrink-0" />
                          <span className="truncate font-medium">{x.label}</span>
                          <span className="sr-only">{said(x)}</span>
                        </button>
                      );
                    return (
                      <button
                        key={x.id}
                        {...common}
                        aria-expanded={members ? false : detail ? pinned === x.id : undefined}
                        data-tone={tone}
                        onPointerEnter={() => setHot([x.id])}
                        onPointerLeave={() => setHot(null)}
                        onFocus={(e) => {
                          setStop(x.id);
                          if (e.currentTarget.matches(":focus-visible")) setHot([x.id]);
                        }}
                        onBlur={() => setHot(null)}
                        title={[x.label, x.tone && x.tone !== "ok" && x.state, x.sub].filter(Boolean).join("\n")}
                        className={cn(
                          "absolute flex items-center gap-2 rounded-lg border bg-card px-2 text-left shadow-soft transition-opacity duration-150 outline-none hover:border-brand-ring focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                          members && "shadow-[3px_3px_0_-1px_var(--card),3px_3px_0_0_var(--border)]",
                          tone === "off" && "border-dashed bg-muted",
                          tone === "bad" && "border-destructive/50",
                          tone === "warn" && "border-warning/50",
                          pinned === x.id && "border-brand-ink ring-1 ring-brand-ink",
                          lit && !lit.has(x.id) && "opacity-30",
                        )}
                      >
                        {xs[x.column].icons && x.icon}
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className={cn("text-[13px] font-medium", wraps(x) ? "line-clamp-2 wrap-anywhere" : "block truncate")}>{wraps(x) ? pieces(x.label).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>) : x.label}</span>
                          {(x.sub || x.state) && (
                            <span className={cn("block truncate text-xs text-muted-foreground", tone === "bad" && "text-destructive", tone === "warn" && "text-warning")}>{tone === "ok" ? x.sub : (x.state ?? x.sub)}</span>
                          )}
                        </span>
                        {tone === "bad" || tone === "warn" ? <TriangleAlert className={cn("size-4 shrink-0", tone === "bad" ? "text-destructive" : "text-warning")} /> : tone === "off" ? <CircleSlash className="size-4 shrink-0 text-muted-foreground" /> : null}
                        {members ? (
                          <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">
                            {members.length}
                            <ChevronDown className="size-3.5 -rotate-90" />
                          </span>
                        ) : (
                          x.value && <span data-value="" className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums [&_svg]:size-3.5">{x.value}</span>
                        )}
                        <span className="sr-only">{said(x)}</span>
                      </button>
                    );
                  })}
                  {tip && (
                    <div className="pointer-events-none absolute z-10 flex w-max max-w-64 flex-col gap-0.5 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md" style={{ left: Math.min(tip.x + 14, width - 230), top: tip.y + 14 }}>
                      <span className="text-muted-foreground">
                        {shown.nodes.find((x) => x.id === tip.band.link.from)?.label} → {shown.nodes.find((x) => x.id === tip.band.link.to)?.label}
                      </span>
                      {tip.band.link.tip ?? <span className="font-medium">{t("flow.carries", { count: tip.band.link.value })}</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        )}
      </div>
      {detail && (
        <Popover open={!!pin && !asTable} onOpenChange={(on, e) => {
          // A press on the node itself is the node's to answer.
          if (!on && !els.current.get(pinned ?? "")?.contains(e.event.target as Node)) setPinned(null);
          else if (!on && e.reason === "escape-key") setPinned(null);
        }}>
          <PopoverContent side="bottom" align="start" sideOffset={8} className="w-80 gap-3" anchor={() => els.current.get(pinned ?? "") ?? null} finalFocus={() => els.current.get(stop ?? "") ?? null}>
            {pin && (
              <>
                <div className="flex items-center gap-2.5">
                  {pin.icon}
                  <PopoverTitle className="min-w-0 break-words">{pin.label}</PopoverTitle>
                </div>
                {detail(pin, () => setPinned(null))}
              </>
            )}
          </PopoverContent>
        </Popover>
      )}
      {legend && !asTable && kept.size > 0 && <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t px-4 py-2.5 text-xs text-muted-foreground sm:px-5">{legend}</div>}
    </div>
  );
}

// FlowKey is an entry of a legend: a stroke as the bands have it, and what it
// means.
export function FlowKey({ color = "var(--flow-band)", dashed, width = 3, children }: { color?: string; dashed?: boolean; width?: number; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="22" height="8" aria-hidden="true">
        <line x1="1" x2="21" y1="4" y2="4" stroke={color} strokeWidth={width} strokeDasharray={dashed ? "5 3" : undefined} opacity="0.7" />
      </svg>
      {children}
    </span>
  );
}

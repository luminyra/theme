// The arithmetic of a flow graph: what is on a node's way, what is left when
// it is searched, which nodes stand for several, and where everything goes.
// It draws nothing (flow-graph.tsx does) and knows nothing of the DOM.

export interface GraphNode {
  id: string;
  // column is how far along the way it stands, 0 the first.
  column: number;
  label: string;
  // group names the group it may be folded into with others of its column.
  group?: string;
}

export interface GraphLink {
  from: string;
  to: string;
  // value is how much goes this way: requests, or routes. The band is as wide.
  value: number;
}

// chain is everything on the way through some nodes: what leads to them and
// what they lead to, but not what merely shares a part of the way.
export function chain(ids: Iterable<string>, links: GraphLink[]): Set<string> {
  const start = [...ids];
  const next = new Map<string, string[]>();
  const back = new Map<string, string[]>();
  for (const l of links) {
    next.set(l.from, [...(next.get(l.from) ?? []), l.to]);
    back.set(l.to, [...(back.get(l.to) ?? []), l.from]);
  }
  const on = new Set(start);
  for (const ways of [next, back]) {
    const seen = new Set(start);
    const todo = [...start];
    for (let id = todo.pop(); id !== undefined; id = todo.pop()) {
      for (const to of ways.get(id) ?? []) {
        if (seen.has(to)) continue;
        seen.add(to);
        on.add(to);
        todo.push(to);
      }
    }
  }
  return on;
}

export interface Folded<N extends GraphNode, L extends GraphLink> {
  nodes: N[];
  links: L[];
  // members are the nodes a folded node stands for.
  members: Map<string, N[]>;
}

// fold puts one node in the place of the members of each closed group, with
// their links added up; join says what else becomes of two links that are now
// one. A group of one is no group.
export function fold<N extends GraphNode, L extends GraphLink>(nodes: N[], links: L[], closed: (group: string) => boolean, stand: (group: string, members: N[]) => N, join: (a: L, b: L) => Partial<L> = () => ({})): Folded<N, L> {
  const groups = new Map<string, N[]>();
  for (const n of nodes) if (n.group) groups.set(n.group, [...(groups.get(n.group) ?? []), n]);
  const into = new Map<string, string>();
  const members = new Map<string, N[]>();
  const out: N[] = [];
  for (const n of nodes) {
    const all = n.group ? groups.get(n.group)! : [];
    if (all.length < 2 || !closed(n.group!)) {
      out.push(n);
      continue;
    }
    if (all[0] === n) {
      const one = stand(n.group!, all);
      members.set(one.id, all);
      out.push(one);
      for (const m of all) into.set(m.id, one.id);
    }
  }
  const sums = new Map<string, L>();
  for (const l of links) {
    const from = into.get(l.from) ?? l.from;
    const to = into.get(l.to) ?? l.to;
    const key = `${from}\n${to}`;
    const was = sums.get(key);
    sums.set(key, was ? { ...was, ...join(was, l), value: was.value + l.value } : { ...l, from, to });
  }
  return { nodes: out, links: [...sums.values()], members };
}

export interface Placed {
  y: number;
  height: number;
}

export interface Band<L extends GraphLink = GraphLink> {
  link: L;
  // Where the band leaves and arrives, at its middle.
  y0: number;
  y1: number;
  width: number;
}

export interface Layout<L extends GraphLink = GraphLink> {
  at: Map<string, Placed>;
  bands: Band<L>[];
  height: number;
}

export interface Measures {
  heightOf: (id: string) => number;
  gap: number;
  // scale is the width of a band whose value is 1.
  scale: number;
  // least is the width of the thinnest band.
  least: number;
}

// scaleOf is the width of a band per unit such that the busiest node's bands
// take most of its edge, and a graph where everything is one of something is
// drawn in lines and not in planks.
export function scaleOf(links: GraphLink[], edge = 30, line = 5): number {
  const sums = new Map<string, number>();
  for (const l of links) {
    sums.set(`>${l.from}`, (sums.get(`>${l.from}`) ?? 0) + l.value);
    sums.set(`<${l.to}`, (sums.get(`<${l.to}`) ?? 0) + l.value);
  }
  const most = Math.max(0, ...sums.values());
  if (most === 0) return 0;
  const least = Math.min(...links.map((l) => l.value).filter((v) => v > 0));
  return Math.min(edge / most, line / least);
}

// settle places boxes as near to where they want to be as they can be without
// touching, in the order given: those that would overlap move as one.
export function settle(boxes: { want: number; height: number }[], gap: number): number[] {
  const blocks: { from: number; to: number; sum: number; top: number }[] = [];
  const offset: number[] = [];
  let run = 0;
  boxes.forEach((b, i) => {
    offset[i] = run;
    run += b.height + gap;
    // Each box asks for a top, less what stands before it in its block.
    let block = { from: i, to: i, sum: b.want - b.height / 2 - offset[i], top: 0 };
    block.top = block.sum;
    for (let last = blocks.at(-1); last && last.top > block.top; last = blocks.at(-1)) {
      blocks.pop();
      const sum = last.sum + block.sum;
      block = { from: last.from, to: i, sum, top: sum / (i - last.from + 1) };
    }
    blocks.push(block);
  });
  const tops: number[] = [];
  for (const b of blocks) for (let i = b.from; i <= b.to; i++) tops[i] = b.top + offset[i];
  return tops;
}

// layout stacks the fullest column in the order given and settles the others
// beside it, each node level with the middle of what it is joined to, so that
// bands run flat and cross little.
export function layout<N extends GraphNode, L extends GraphLink>(nodes: N[], links: L[], { heightOf, gap, scale, least }: Measures): Layout<L> {
  const columns = [...new Set(nodes.map((n) => n.column))].sort((a, b) => a - b).map((c) => nodes.filter((n) => n.column === c));
  const tall = (ns: N[]) => ns.reduce((h, n) => h + heightOf(n.id) + gap, -gap);
  const at = new Map<string, Placed>();
  if (columns.length === 0) return { at, bands: [], height: 0 };
  const main = columns.reduce((best, c, i) => (tall(c) > tall(columns[best]) ? i : best), 0);
  let y = 0;
  for (const n of columns[main]) {
    const height = heightOf(n.id);
    at.set(n.id, { y, height });
    y += height + gap;
  }
  const middle = (id: string) => at.get(id)!.y + at.get(id)!.height / 2;
  const place = (i: number) => {
    const column = columns[i];
    const want = new Map<string, number>();
    for (const n of column) {
      const ends = links.flatMap((l) => (l.from === n.id && at.has(l.to) ? [{ id: l.to, v: l.value }] : l.to === n.id && at.has(l.from) ? [{ id: l.from, v: l.value }] : []));
      const all = ends.reduce((s, e) => s + e.v, 0);
      want.set(n.id, all ? ends.reduce((s, e) => s + middle(e.id) * e.v, 0) / all : ends.length ? middle(ends[0].id) : Infinity);
    }
    // The members of a group stay together, where their middle is.
    const units = new Map<string, N[]>();
    for (const n of column) units.set(n.group ?? n.id, [...(units.get(n.group ?? n.id) ?? []), n]);
    // The heading of a group has no links of its own, and stands with its first.
    for (const ns of units.values()) {
      const joined = ns.find((n) => Number.isFinite(want.get(n.id)!));
      if (joined) for (const n of ns) if (!Number.isFinite(want.get(n.id)!)) want.set(n.id, want.get(joined.id)!);
    }
    const mean = (ns: N[]) => ns.reduce((s, n) => s + want.get(n.id)!, 0) / ns.length;
    const order = [...units.values()].sort((a, b) => (mean(a) === mean(b) ? 0 : mean(a) - mean(b))).flat();
    // What nothing leads to or from goes last.
    const last = Math.max(0, ...[...at.values()].map((p) => p.y + p.height));
    const tops = settle(order.map((n) => ({ want: Number.isFinite(want.get(n.id)!) ? want.get(n.id)! : last, height: heightOf(n.id) })), gap);
    order.forEach((n, k) => at.set(n.id, { y: tops[k], height: heightOf(n.id) }));
  };
  for (let i = main - 1; i >= 0; i--) place(i);
  for (let i = main + 1; i < columns.length; i++) place(i);

  const top = Math.min(...[...at.values()].map((p) => p.y));
  for (const p of at.values()) p.y -= top;
  const height = Math.max(...[...at.values()].map((p) => p.y + p.height));

  // A node's bands leave and arrive side by side about its middle, in the
  // order of where they go, so that they do not cross at its edge.
  const drawn = links.filter((l) => at.has(l.from) && at.has(l.to)).map((link): Band<L> => ({ link, y0: 0, y1: 0, width: Math.max(least, link.value * scale) }));
  const stack = (side: "from" | "to", other: "from" | "to", set: (b: Band<L>, y: number) => void) => {
    const byNode = new Map<string, Band<L>[]>();
    for (const b of drawn) byNode.set(b.link[side], [...(byNode.get(b.link[side]) ?? []), b]);
    for (const [id, bands] of byNode) {
      bands.sort((a, b) => middle(a.link[other]) - middle(b.link[other]));
      let y = middle(id) - bands.reduce((s, b) => s + b.width, 0) / 2;
      for (const b of bands) {
        set(b, y + b.width / 2);
        y += b.width;
      }
    }
  };
  stack("from", "to", (b, y) => (b.y0 = y));
  stack("to", "from", (b, y) => (b.y1 = y));
  return { at, bands: drawn, height };
}

// pieces cuts a name where a line may end: after a space or a mark such as the
// dots of a host, and between letters that are words by themselves, though not
// so that a line would start with a closing mark or end with an opening one.
export const pieces = (name: string) =>
  name.split(/(?<=[\s\-./:@_])|(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])(?![，。、；：！？」』）》])|(?<![「『（《])(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])/u).filter(Boolean);

// inTwo is how wide a name is on two lines, cut where that is narrowest. A
// name that cannot be cut is as wide as it is.
export function inTwo(name: string, wide: (text: string) => number): number {
  const parts = pieces(name);
  let least = wide(name);
  for (let i = 1; i < parts.length; i++) least = Math.min(least, Math.max(wide(parts.slice(0, i).join("").trimEnd()), wide(parts.slice(i).join(""))));
  return least;
}

// share gives columns their widths out of what there is. wants are widths each
// would have, from what it cannot do without to what it would like, each as
// large as the one before; they are met in turn, and the first that cannot be
// met for all is met for the smallest, with the others alike. What is left
// after the last goes by how large each is meant to be beside the others.
export function share(room: number, wants: number[][], sizes: number[]): number[] {
  const sum = (ws: number[]) => ws.reduce((a, b) => a + b, 0);
  // most is the largest of what may be asked for that keeps within the room.
  const most = (at: (x: number) => number[], top: number) => {
    let low = 0;
    let high = top;
    for (let i = 0; i < 40; i++) {
      const x = (low + high) / 2;
      if (sum(at(x)) > room) high = x;
      else low = x;
    }
    return at(low);
  };
  let have = sizes.map(() => 0);
  for (const want of wants) {
    const next = want.map((w, i) => Math.max(w, have[i]));
    if (sum(next) > room) {
      const was = have;
      return most((x) => next.map((w, i) => Math.max(was[i], Math.min(w, x))), Math.max(...next));
    }
    have = next;
  }
  return most((x) => sizes.map((s, i) => Math.max(have[i], s * x)), room / Math.min(...sizes));
}

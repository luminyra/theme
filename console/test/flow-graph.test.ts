import assert from "node:assert/strict";
import { test } from "node:test";

import { chain, fold, type GraphNode, layout, scaleOf, settle } from "../src/lib/flow-graph.ts";

const nodes: GraphNode[] = [
  { id: "h1", column: 0, label: "a.example.com" },
  { id: "h2", column: 0, label: "b.example.com" },
  { id: "r1", column: 1, label: "one", group: "g" },
  { id: "r2", column: 1, label: "two", group: "g" },
  { id: "r3", column: 1, label: "three" },
  { id: "c1", column: 2, label: "alpha" },
];
const links = [
  { from: "h1", to: "r1", value: 1 },
  { from: "h1", to: "r2", value: 1 },
  { from: "h2", to: "r3", value: 1 },
  { from: "r1", to: "c1", value: 1 },
  { from: "r2", to: "c1", value: 1 },
  { from: "r3", to: "c1", value: 1 },
];

test("a chain is what leads to a node and what it leads to, not its neighbours", () => {
  assert.deepEqual([...chain(["r1"], links)].sort(), ["c1", "h1", "r1"]);
  assert.deepEqual([...chain(["h1"], links)].sort(), ["c1", "h1", "r1", "r2"]);
  assert.equal(chain(["c1"], links).size, 6);
  // A loop, such as a route that falls back to one that falls back to it, ends.
  assert.equal(chain(["x"], [{ from: "x", to: "y", value: 1 }, { from: "y", to: "x", value: 1 }]).size, 2);
});

test("a closed group is one node, and its links add up", () => {
  const f = fold(nodes, links, () => true, (g, ms) => ({ ...ms[0], id: g, label: `${ms.length}` }));
  assert.deepEqual(f.nodes.map((n) => n.id), ["h1", "h2", "g", "r3", "c1"]);
  assert.deepEqual(f.links.find((l) => l.from === "h1"), { from: "h1", to: "g", value: 2 });
  assert.equal(f.members.get("g")?.length, 2);
  assert.equal(fold(nodes, links, () => false, (_, ms) => ms[0]).nodes.length, nodes.length);
});

test("boxes that would overlap move as one, and the others stay", () => {
  assert.deepEqual(settle([{ want: 10, height: 10 }, { want: 10, height: 10 }, { want: 100, height: 10 }], 0), [0, 10, 95]);
});

test("nothing overlaps, and bands leave from within their node", () => {
  const l = layout(nodes, links, { heightOf: () => 40, gap: 10, scale: scaleOf(links), least: 2 });
  for (const column of [0, 1, 2]) {
    const ys = nodes.filter((n) => n.column === column).map((n) => l.at.get(n.id)!.y).sort((a, b) => a - b);
    ys.forEach((y, i) => i && assert.ok(y - ys[i - 1] >= 50 - 1e-9));
  }
  assert.equal(l.bands.length, links.length);
  for (const b of l.bands) {
    const from = l.at.get(b.link.from)!;
    assert.ok(b.y0 - b.width / 2 >= from.y && b.y0 + b.width / 2 <= from.y + from.height);
  }
  assert.ok(Math.min(...[...l.at.values()].map((p) => p.y)) === 0);
});

test("the busiest node's bands take most of its edge; single ones are lines", () => {
  assert.equal(scaleOf([{ from: "a", to: "b", value: 1 }]), 5);
  assert.equal(scaleOf([{ from: "a", to: "b", value: 3000 }]), 5 / 3000);
  assert.equal(scaleOf([{ from: "a", to: "b", value: 1000 }, { from: "c", to: "b", value: 1 }]), 30 / 1001);
  assert.equal(scaleOf([]), 0);
});

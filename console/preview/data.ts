import type { Tone } from "@luminyra/console/cells";

export interface Item {
  name: string;
  kind: string;
  state: "running" | "waiting" | "failed";
  count: number;
  tags: string[];
  updated: string;
}

const names = ["alder", "birch", "cedar", "elm", "fir", "hazel", "larch", "maple", "oak", "pine", "rowan", "spruce"];

export const items: Item[] = names.map((name, i) => ({
  name,
  kind: i % 2 ? "worker" : "service",
  state: (["running", "running", "waiting", "failed"] as const)[i % 4],
  count: (i * 7919) % 1000,
  tags: i % 3 ? ["eu", "daily"] : [],
  updated: new Date(Date.now() - (i * 7 + 1) * 3_600_000).toISOString(),
}));

export const tones: Record<Item["state"], Tone> = { running: "ok", waiting: "warn", failed: "bad" };

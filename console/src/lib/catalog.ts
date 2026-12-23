// Catalog is a language's strings, nested by section.
export interface Catalog {
  [key: string]: string | Catalog;
}

// merge lays a console's strings over the shared ones: a console words a
// shared string its own way by having the same key in its own catalog.
export function merge(shared: Catalog, own: Catalog): Catalog {
  const out: Catalog = { ...shared };
  for (const [k, v] of Object.entries(own)) {
    const under = out[k];
    out[k] = typeof v === "object" && typeof under === "object" ? merge(under, v) : v;
  }
  return out;
}

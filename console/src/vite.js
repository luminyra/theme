import { existsSync } from "node:fs";
import path from "node:path";

// This is JavaScript, as Node runs it from node_modules.

// lookFirst is the console's Vite plugin: it holds the page's first paint until
// the console's script has run, which startTheme begins with the scheme that was
// picked. Otherwise a browser may paint the empty page in the system's scheme
// first. Vite drops the attribute when it stands in index.html. A browser that
// does not know it paints as it did.
export function lookFirst() {
  return {
    name: "luminyra:look-first",
    transformIndexHtml: { order: "post", handler: (/** @type {string} */ html) => html.replace('<script type="module" crossorigin', '<script type="module" blocking="render" crossorigin') },
  };
}

// What the consoles on one page must have one copy of: each keeps something
// of the page's, or hands it down through React.
const shared = [
  "@base-ui/react",
  "@hookform/resolvers",
  "@luminyra/console",
  "@tanstack/react-query",
  "@tanstack/react-router",
  "@tanstack/react-table",
  "class-variance-authority",
  "cmdk",
  "cn",
  "i18next",
  "i18next-browser-languagedetector",
  "lucide-react",
  "motion",
  "react",
  "react-day-picker",
  "react-dom",
  "react-hook-form",
  "react-i18next",
  "recharts",
  "sonner",
  "zod",
];

// What the sources of a console import from those, for the dev server to
// bundle beforehand.
const bundled = ["@base-ui/react/*", "@hookform/resolvers/zod", "@tanstack/react-query", "@tanstack/react-router", "@tanstack/react-table", "class-variance-authority", "cmdk", "cn", "i18next", "i18next-browser-languagedetector", "lucide-react", "motion/react", "react", "react-day-picker", "react-day-picker/locale", "react-dom", "react-dom/client", "react-hook-form", "react-i18next", "react/jsx-dev-runtime", "react/jsx-runtime", "recharts", "sonner", "zod", "zod/v4/locales/en.js", "zod/v4/locales/zh-CN.js"];

// embedConsoles is the Vite plugin of a page that embeds other consoles, by
// the names of their packages. They come as source: an import of @/… is of
// the package it stands in, and what they share is one copy, the page's own.
// The page lists all of `shared` among its dependencies, and leaves the alias
// @ to this plugin, for its own files too.
/** @param {string[]} packages */
export function embedConsoles(packages) {
  /** @type {Map<string, string>} */
  const roots = new Map();
  // rootOf is the folder of the package that a file belongs to.
  const rootOf = (/** @type {string} */ file) => {
    const start = path.dirname(file);
    const known = roots.get(start);
    if (known) return known;
    let dir = start;
    while (!existsSync(path.join(dir, "package.json"))) {
      const up = path.dirname(dir);
      if (up === dir) return start;
      dir = up;
    }
    roots.set(start, dir);
    return dir;
  };
  return {
    name: "luminyra:embed-consoles",
    enforce: "pre",
    config: () => ({
      resolve: { dedupe: shared },
      optimizeDeps: { exclude: ["@luminyra/console", ...packages], include: bundled },
    }),
    /**
     * @this {{ resolve: (id: string, importer: string, options: object) => Promise<unknown> }}
     * @param {string} id
     * @param {string | undefined} importer
     * @param {object} options
     */
    resolveId(id, importer, options) {
      if (!id.startsWith("@/") || !importer) return null;
      return this.resolve(path.join(rootOf(importer.split("?")[0]), "src", id.slice(2)), importer, { ...options, skipSelf: true });
    },
  };
}

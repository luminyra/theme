// lookFirst is the console's Vite plugin: it holds the page's first paint until
// the console's script has run, which startTheme begins with the scheme that was
// picked. Otherwise a browser may paint the empty page in the system's scheme
// first. Vite drops the attribute when it stands in index.html. A browser that
// does not know it paints as it did. This is JavaScript, as Node runs it from
// node_modules.
export function lookFirst() {
  return {
    name: "luminyra:look-first",
    transformIndexHtml: { order: "post", handler: (/** @type {string} */ html) => html.replace('<script type="module" crossorigin', '<script type="module" blocking="render" crossorigin') },
  };
}

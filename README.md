<img align="right" src="https://images.luminyra.dev/luminyra/github/theme/logo-v5.webp" alt="A fan of cream, coral, and dark brown color swatches." width="96" height="96">

# theme

`@luminyra/theme` is the shared theme for Luminyra front ends: color scales, type styles, radius, shadows, and materials. It ships CSS files and nothing else: no component classes in the theme and no React components. The look of the consoles, `console.css`, is a file of its own, and their React parts are a separate package, [`@luminyra/console`](console/README.md).

<p align="center"><img src="https://images.luminyra.dev/luminyra/github/theme/cover-v4.webp" alt="A fan of paint swatches sits beside a two-tone brush stroke." width="640"></p>

| Import | File | For |
| --- | --- | --- |
| `@luminyra/theme` | `theme.css` | Tailwind CSS 4.3 or later. Imports the tokens and adds utilities such as `bg-background`, `text-label-14`, and `material-small`. |
| `@luminyra/theme/tokens.css` | `tokens.css` | Any CSS. Plain custom properties named `--lm-*`. |

## Install

```sh
pnpm add @luminyra/theme
```

With Tailwind CSS:

```css
@import "tailwindcss";
@import "@luminyra/theme";
```

```tsx
<html lang="zh-CN">
  <body className="bg-background font-sans text-copy-14 text-ink">
    <article className="material-small p-5">
      <h2 className="text-heading-20">订单</h2>
      <p className="text-muted">昨天 18:40 已发货</p>
    </article>
  </body>
</html>
```

Without Tailwind CSS:

```css
@import "@luminyra/theme/tokens.css";

.card {
  background: var(--lm-surface);
  border-radius: calc(var(--lm-radius) * 0.75);
  box-shadow: var(--lm-shadow-small);
  color: var(--lm-ink);
}
```

The theme names Noto Sans SC but does not ship font files. Load the font in the application, for example with `@fontsource-variable/noto-sans-sc`.

## Light and dark

<p align="center"><a href="https://images.luminyra.dev/luminyra/github/theme/demo-v4.webp"><img src="https://images.luminyra.dev/luminyra/github/theme/demo-v4.webp" alt="Both cards use var(--lm-surface). The surface switches from white in light mode to dark gray in dark mode." width="760"></a></p>

The page follows the system. To force a scheme, put `class="light"` or `class="dark"` on the document element, or on any element to change only that part of the page. `data-theme="light"` and `data-theme="dark"` work the same way. Scopes nest, and the nearest one wins, for the tokens and for Tailwind's `dark:` variant alike.

Prefer the tokens over `dark:` utilities. The tokens already switch.

With [next-themes](https://github.com/pacocoursey/next-themes), either attribute works:

```tsx
<html lang="zh-CN" suppressHydrationWarning>
  <body>
    <ThemeProvider attribute="class">{children}</ThemeProvider>
  </body>
</html>
```

The tokens use `light-dark()`, and `dark:` uses `@scope`. Both work in Chrome 123, Firefox 146, and Safari 17.5 or later. Vite and Next.js builds for older browsers rewrite `light-dark()` into variables that settle where they are declared, so the tokens are declared again on every scope. The browser tests check nested scopes in Chromium, Firefox, and WebKit, with and without that rewrite.

## Colors

Two scales, `neutral` and `accent`, run from 100 to 1000. Each step has the same job on both scales:

| Step | Job |
| --- | --- |
| 100 | Default background |
| 200 | Hover background |
| 300 | Active background |
| 400 | Default border |
| 500 | Hover border |
| 600 | Active border |
| 700 | Solid fill |
| 800 | Hover solid fill |
| 900 | Secondary text and icons |
| 1000 | Primary text and icons |

Colors are written in OKLCH. Neutral steps are pure grays. The accent is anchored at `oklch(0.586 0.147 8.7)` (light 700) and `oklch(0.798 0.097 8.2)` (dark 700). The theme owns the `neutral` name and removes Tailwind's `neutral-50`…`950`, so `neutral-500` is the hover border, not a mid gray.

Pages use the semantic names first:

| Name | Use |
| --- | --- |
| `background` | Page background |
| `surface` | A layer raised above the page |
| `sunk` | An area set apart from its surroundings, such as an input or code block. Darker than the page in light mode, slightly lighter than surfaces in dark mode. |
| `ink`, `muted` | Primary and secondary text |
| `line` | Borders |
| `accent`, `accent-hover` | Solid accent fills |
| `accent-ink` | Accent text and links. `accent` itself is too light for small text on a light page. |
| `on-accent` | Text on a solid accent |
| `focus` | Focus rings: `outline-focus focus-visible:outline-2 focus-visible:outline-offset-2` |
| `danger`, `success`, `warning` | Status text, icons, and fills. Use opacity for tints, as in `bg-danger/10`. |
| `on-danger` | Text on a solid `danger` |

The tests hold text and fills to WCAG AA (4.5:1, or 3:1 for the focus ring) in both schemes.

## Type

Each style sets size, line height, tracking, and weight together.

| Style | Use |
| --- | --- |
| `text-heading-32`, `text-heading-24`, `text-heading-20` | Headings |
| `text-label-16`, `text-label-14`, `text-label-12` | Single lines of interface text. `label-14` is the default. |
| `text-copy-16`, `text-copy-14` | Paragraphs. `copy-14` is the default. |

Headings and labels tighten Latin text. Inside `lang="zh"`, `ja`, or `ko`, tracking is zero, because those glyphs already fill their em box.

## Radius and materials

`--lm-radius` (8px) is the only radius. `rounded-sm`, `rounded-md`, and `rounded-lg` are 0.75×, 1×, and 1.5× of it, and the materials use the same steps.

| Material | Use | Radius |
| --- | --- | --- |
| `material-base` | Flat panel with a 1px edge | `sm` |
| `material-small` | Slightly raised | `sm` |
| `material-medium` | Raised | `lg` |
| `material-menu` | Menus | `lg` |
| `material-modal` | Dialogs | `lg` |

The edge is part of the shadow (`--lm-shadow-*`), not a border. Dark mode uses a white edge and deeper shades so the edge stays visible. The shadows are also available as `shadow-base` through `shadow-modal`.

Color transitions use `--lm-duration` (150ms), which drops to zero under `prefers-reduced-motion: reduce`.

## Console look

`console.css` is the shared look of Luminyra's consoles: white cards, each with a hairline around it, on a page a cool shade off white, between a white sidebar and top bar. It is separate, so sites that import only the theme get none of it.

```css
@import "tailwindcss";
@import "@luminyra/theme";
@import "@luminyra/theme/console.css";
```

The brand color, blue unless a console says otherwise, is kept for what is pressed, selected or linked. Another one is `--lm-brand` with `-hover`, `-wash`, `-ink`, `-ring`, and `--lm-on-brand` to match, set on the same selectors as any color; the neutrals stay as they are. In the dark, neutrals are close to gray and never brown, and what lies higher is lighter.

| Name | Use |
| --- | --- |
| `bg-bar`, `text-on-bar`, `text-on-bar-muted` | The bars around the page: the sidebar and the top bar |
| `bg-sheet` | The page |
| `--lm-sheet-raised`, `--lm-sheet-sunk`, `--lm-sheet-float` | A card on it, a table's head or a tile, and what floats, such as a menu |
| `--lm-sheet-ink`, `--lm-sheet-muted` | Text, and secondary text |
| `--lm-sheet-line`, `--lm-sheet-line-strong` | The hairline of a card or between rows, and the edge of a checkbox and the like, which contrasts at least 3 to 1 |
| `control` | A field: its light edge, and how it looks when pointed at, in use, wrong, off or only to be read. The edge alone is below 3 to 1, so give every field a label, and a placeholder where it helps; `prefers-contrast: more` darkens it. |
| `bg-brand`, `bg-brand-wash`, `text-brand-ink` | What is pressed, what is selected, and a link |
| `picture` | The product's drawing, whole on its own paper, with its corners rounded, dimmed in the dark. Keep it small on a page of data. |
| `pill` with `pill-ok`, `pill-warn`, `pill-bad`, `pill-off`, `pill-info` | A state, as a dot and a word |
| `tint-1` … `tint-8` | Apps and people. Give apps their tints in order of creation, so the first eight all differ. |
| `text-title`, `text-section` | A page's title and its sections' titles |

```tsx
<div className="bg-sheet p-6 text-(--lm-sheet-ink)">
  <article className="flex items-center gap-3 rounded-xl border border-(--lm-sheet-line) bg-(--lm-sheet-raised) p-4">
    <span className="tint-1 grid size-10 place-items-center rounded-lg">W</span>
    ward <span className="pill pill-ok">Active</span>
  </article>
</div>
```

The shell, tables, forms and pages drawn this way are in [`@luminyra/console`](console/README.md).

## Overriding tokens

Every token sits in the `theme` cascade layer, so a page's own unlayered CSS overrides it, whatever the import order or specificity.

```css
:root {
  --lm-radius: 0.375rem;
}
```

Colors that differ between schemes are declared on each scope, so override them on the same selectors, as `light-dark()` pairs. A different brand replaces the whole accent scale this way:

```css
:root,
.light,
.dark,
[data-theme="light"],
[data-theme="dark"] {
  --lm-accent-100: light-dark(oklch(0.97 0.014 250), oklch(0.28 0.05 250));
  /* … 200 to 900 … */
  --lm-accent-1000: light-dark(oklch(0.32 0.1 250), oklch(0.961 0.02 250));
}
```

Tune each step for the new hue rather than changing the hue alone. At the same lightness and chroma, most hues give white text on the light `accent` less than 4.5:1 contrast. Check the result against the pairs in `test/theme.test.js`.

If the page uses its own cascade layers, declare `theme` first, as Tailwind does: `@layer theme, base, components, utilities;`.

## Versioning

Releases follow semver; see [CHANGELOG.md](CHANGELOG.md). Removing or renaming a token, utility, or material, or changing the job of a step, is a breaking change. Adjusting a color value or shadow depth is not, but the changelog says so.

## Develop

Node 24 and pnpm 12.

```sh
pnpm install
pnpm dev            # preview at preview/
pnpm test           # compiled output and contrast
pnpm exec playwright install chromium firefox webkit
pnpm test:browser   # nested schemes in three engines
```

To release, update `version` in `package.json` and the changelog, then push a `vX.Y.Z` tag. The release workflow checks the tag against `package.json` and publishes to npm with provenance.

## License

[MIT](LICENSE)

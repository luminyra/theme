# theme

`@luminyra/theme` is the shared theme for Luminyra front ends: color scales, type styles, radius, shadows, and materials. It ships two CSS files and nothing else: no component classes and no React components.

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

The theme names Noto Sans SC but does not ship font files. Load the font in the application.

## Light and dark

The page follows the system. Add `class="light"` or `class="dark"` to the document element to force a scheme, or to any element to change only that part of the page. The classes nest, and Tailwind's `dark:` variant follows them. Prefer the tokens over `dark:` utilities; the tokens already switch.

Each color is written once as `light-dark(light, dark)`, which needs Chrome 123, Firefox 120, or Safari 17.5. Builds that target older browsers, such as Vite's and Next.js's, rewrite `light-dark()` into variables. The tokens are declared on `:root`, `.light`, and `.dark` so nested scopes stay correct either way; the browser tests check both forms.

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

Neutral steps are pure grays. The accent is anchored at `#c2506a` (light 700) and `#f4a3b1` (dark 700). The theme owns the `neutral` name and removes Tailwind's `neutral-50`…`950`, so `neutral-500` is the hover border, not a mid gray.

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

## Versioning

Releases follow semver; see [CHANGELOG.md](CHANGELOG.md). Removing or renaming a token, utility, or material, or changing the job of a step, is a breaking change. Adjusting a color value or shadow depth is not, but the changelog says so.

## Develop

Node 24 and pnpm 12.

```sh
pnpm install
pnpm dev            # preview at preview/
pnpm test           # compiled output and contrast
pnpm exec playwright install chromium
pnpm test:browser   # nested schemes in Chromium
```

To release, update `version` in `package.json` and the changelog, then push a `vX.Y.Z` tag. The release workflow checks the tag against `package.json` and publishes to npm with provenance.

## License

[MIT](LICENSE)

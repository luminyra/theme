# Changelog

## [Unreleased]

### Added

- `console.css`, an optional file on top of the theme with the look of Luminyra's consoles: white cards and bars on a page a cool shade off white; `--lm-brand`, which a console or its user may replace, and what goes with it; the sheet, bar and state colors, and eight tints for apps and people; `picture`, `pill` with `pill-ok`, `pill-warn`, `pill-bad`, `pill-off`, and `pill-info`, `tint-1` to `tint-8`; `control`, the look of a field in each of its states; and the `text-title` and `text-section` styles. `theme.css` and `tokens.css` are unchanged.
- `@luminyra/console`, a package of its own in [`console/`](console): the React parts that the consoles share, in the look of `console.css`, with their texts in English and Chinese, the language, the theme color and the scheme as three buttons in the top bar, a preview, and a guide to starting a console. It is installed from git with `&path:/console`. `@luminyra/theme` still ships CSS alone and has no dependencies, and npm does not carry the new package.
- `look_domain` in a console's `config.json`: the consoles below that domain, and a ward with the same `look_domain`, [share the language, the scheme and the theme color](console/README.md#one-look-in-all-of-a-deployments-consoles). A sign-in that fails says why in the language of the page.
- [Charts and flows](console/README.md#charts-and-flows) in `@luminyra/console`: figures with their trend, charts by the day, shares, rankings, states, and `FlowGraph`, which draws what leads where, with a search, a table beside it and the keyboard; an icon for each kind of thing, and a palette of six in `console.css`.
- `filters` and `lib/use-filters` in `@luminyra/console`: the row over a list that narrows it, with its filters in the page's address.
- [`AppMark`](console/README.md#apps-and-their-icons) and `lib/apps` in `@luminyra/console`: an app's icon as it is set at ward, or the letters of its name, in the four sizes that the consoles have. They take the place of a component of each console's own. The tint of the letters is by the app's ID, the same everywhere, and `tintAt`, which gave tints by order, is gone. A console needs ward's origin in `img-src` of its `Content-Security-Policy`.
- [Embedding a console](console/README.md#embedding-a-console): `embed`, `lib/host` and the Vite plugin `embedConsoles` in `@luminyra/console`, by which one console shows the pages of others: `defineModule`, `HomeBody`, which shows four of what waits and leads to the rest, `SessionGate`, `Unserved`, `useHost` and `useHostApp`. The `Shell` of an embedded console draws no frame, and its sidebar, crumbs and search stand in the page's. Its `Connection` has the token and, for a service with a session of its own, `actFor`, which makes that speak for a ward organization.
- `readPart` in `lib/pages`: reads on over empty pages of a list while more follow. `createWard` has `claims`, `expects` and `renewed`. `StateBar` has the tone `info`.
- The theme colors sky, indigo and plum, and colors for the consoles of crate, murmur, lark and bridge.
- `--lm-info` and `text-info`: the color of what is under way, blue in every theme color.

### Changed

- **Breaking:** each console has an instance of i18next of its own. `startI18n` and `renderConsole` take it as `i18n`, and code that is no component reads texts from that instance, as the global one is not started any more. `Shell` takes `width` and `page`.
- Each console has a theme color of its own until the user picks one. A blue picked before without a `look_domain` gives way to it, as it cannot be told from the old default.
- The crumbs stand in the top bar, and the search at its right. The selected page has a bar at its left, and the icon of a figure a tile.
- `Sidebar` no longer takes `roomy`: all consoles have the same spacing.
- `Filters` is one low line, whose filters name themselves; it takes `quick` and `actions`. `Segmented` has a small size, and `Figures` fill their card however many there are.

## [0.1.0] - 2026-12-19

First release, as `v0.1.0`.

### Added

- `tokens.css`: neutral and accent scales from 100 to 1000, semantic colors (`background`, `surface`, `sunk`, `ink`, `muted`, `line`, `accent`, `accent-hover`, `accent-ink`, `on-accent`, `focus`, `danger`, `success`, `warning`, `on-danger`), radius, material shadows, and transition duration, all as `--lm-*` custom properties in OKLCH, inside the `theme` cascade layer so page CSS overrides them.
- Each color is written once with `light-dark()`. The page follows the system scheme. `.light` and `.dark`, or `data-theme="light"` and `data-theme="dark"`, force a scheme on any element; scopes nest and the nearest wins.
- `theme.css`: Tailwind CSS 4.3 utilities for the colors, type styles from `heading-32` to `copy-14`, `rounded-sm`/`md`/`lg`, `shadow-*`, `material-base` through `material-modal`, and a `dark:` variant built on `@scope` that resolves nested scopes like the tokens.
- Latin-only tracking: headings and labels keep normal spacing in Chinese, Japanese, and Korean.

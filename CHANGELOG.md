# Changelog

## [Unreleased]

### Added

- `ticket.css`, an optional file on top of the theme with the ticket look of Luminyra's consoles: `--lm-brand` and a field derived from it, the sheet, ticket paper, state colors, and eight tints for apps and people; `ticket`, `torn`, `drawing`, `pill` with `pill-ok`, `pill-warn`, `pill-bad`, `pill-off`, and `pill-info`, `tint-1` to `tint-8`; and the `text-title` and `text-section` styles. `theme.css` and `tokens.css` are unchanged.
- `@luminyra/console`, a package of its own in [`console/`](console): the React parts that the consoles share, in the ticket look, with their texts in English and Chinese, a preview and a guide to starting a console. It is installed from git with `&path:/console`. `@luminyra/theme` still ships CSS alone and has no dependencies, and npm does not carry the new package.

## [0.1.0] - 2026-12-19

First release, as `v0.1.0`.

### Added

- `tokens.css`: neutral and accent scales from 100 to 1000, semantic colors (`background`, `surface`, `sunk`, `ink`, `muted`, `line`, `accent`, `accent-hover`, `accent-ink`, `on-accent`, `focus`, `danger`, `success`, `warning`, `on-danger`), radius, material shadows, and transition duration, all as `--lm-*` custom properties in OKLCH, inside the `theme` cascade layer so page CSS overrides them.
- Each color is written once with `light-dark()`. The page follows the system scheme. `.light` and `.dark`, or `data-theme="light"` and `data-theme="dark"`, force a scheme on any element; scopes nest and the nearest wins.
- `theme.css`: Tailwind CSS 4.3 utilities for the colors, type styles from `heading-32` to `copy-14`, `rounded-sm`/`md`/`lg`, `shadow-*`, `material-base` through `material-modal`, and a `dark:` variant built on `@scope` that resolves nested scopes like the tokens.
- Latin-only tracking: headings and labels keep normal spacing in Chinese, Japanese, and Korean.

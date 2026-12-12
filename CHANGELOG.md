# Changelog

## [Unreleased]

## [0.1.0] - 2026-12-12

First release, as `v0.1.0`.

### Added

- `tokens.css`: neutral and accent scales from 100 to 1000, semantic colors (`background`, `surface`, `sunk`, `ink`, `muted`, `line`, `accent`, `accent-hover`, `accent-ink`, `on-accent`, `focus`, `danger`, `success`, `warning`, `on-danger`), radius, material shadows, and transition duration, all as `--lm-*` custom properties.
- Each color is written once with `light-dark()`. The page follows the system scheme, and `.light` and `.dark` force a scheme on any element and nest.
- `theme.css`: Tailwind CSS 4.3 utilities for the colors, type styles from `heading-32` to `copy-14`, `rounded-sm`/`md`/`lg`, `shadow-*`, `material-base` through `material-modal`, and a `dark:` variant that follows the same scopes.
- Latin-only tracking: headings and labels keep normal spacing in Chinese, Japanese, and Korean.

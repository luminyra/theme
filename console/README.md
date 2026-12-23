# console

`@luminyra/console` is what Luminyra's web consoles share: the shell, tables, forms, dialogs, overviews and sign-in pages, in the [console look](../README.md#console-look), with their texts in English and Chinese. It is a React 19 package beside the theme; `@luminyra/theme` itself stays CSS without dependencies, and a site that uses only the theme installs nothing from here.

It ships TypeScript source, which the console's Vite compiles. What it needs, from React to TanStack Router, are peer dependencies, so a console holds one copy of each. The theme is not declared among them, because pnpm refuses a dependency from git below another: name both, at the same commit, and import both style sheets. It is installed from git:

```json
"@luminyra/theme": "github:luminyra/theme#<commit>",
"@luminyra/console": "github:luminyra/theme#<commit>&path:/console"
```

## What is in it

`pnpm dev` shows every part over made-up data. Each file of `src` is an import, such as `@luminyra/console/data-table/data-table`.

| For | Files |
| --- | --- |
| Starting up | `console` (`renderConsole`), `theme-provider`, `lib/i18n`, `lib/query` (sessions that end, errors as toasts, lists read again after a change), `styles.css` |
| Around the page | `shell`, `sidebar`, `user-menu`, `command-palette`, `crumbs`, `page-header`, `not-found` |
| The overview | `overview`: `Counts`, `Todos`, `Picture` and their columns |
| Lists | `data-table/*`, `cells`, `row-menu`, `tags`, `when` |
| Detail pages | `detail-header`, `section`, `facts` |
| Forms and dialogs | `form-dialog`, `form-section`, `form-field`, `confirm-dialog`, `secret-dialog`, `select-dropdown`, `combobox-dropdown`, `check-list`, `tag-input`, `segmented`, `accent-picker` |
| States | `error-alert`, `empty-state`, `booting`, `ui/skeleton` |
| Signing in | `pass-page`, with `look-menus` in its corner for the language and the scheme; `lib/ward` signs in at [ward](https://github.com/luminyra/ward), keeps the session in the tab and renews it; `lib/oidc` holds the protocol's checks alone |
| Basic controls | `ui/*`, [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com) |

A part belongs here when two consoles draw it alike, or differ only in what they pass to it. What a product alone has, such as its API client, its navigation, what it does when a sign-in fails, or a dialog with steps of its own, stays in that console: do not add a switch here for one of them.

A console gives its texts to `startI18n`. They lie over the shared ones, so a console may also reword a shared text by using its key. `lib/format` is JavaScript with types beside it, because Node's test runner reads it from `node_modules`.

## A new console

Start from [till's](https://github.com/luminyra/till/tree/main/web): it signs in at ward, calls a server of its own and has no switcher in its sidebar.

1. **Copy the frame** from `till/web` to your `web/`: everything beside `src` except `README.md` and `pnpm-lock.yaml`; and from `src`: `main.tsx`, `app.tsx`, `i18n.ts`, `i18next.d.ts`, `zod.ts`, `styles.css`, `router.tsx`, `context/`, `features/auth/`, `components/layout/`, and in `lib/`: `api.ts`, `queries.ts`, `query-keys.ts` with its test, and `ward.ts`. Leave `patches/` and the `./zod` import at the top of `main.tsx` as they are: the CSP depends on both.
2. **Name it.** Replace `till` where it is the product: `package.json`, `index.html`, `vite.config.ts`, `Dockerfile`, `deploy/`, `main.tsx`, `i18n.ts`, and both keys in `lib/ward.ts`, which no other console may have, because consoles may share an origin. In `main.tsx`, drop `changedAnyway`: it is till's rule for money. Then `pnpm install`.
3. **Give it its art**: `public/logo.webp` (256 × 256) and `public/cover.webp` (640 × 480), the same as in the repository's README. `sh scripts/icons.sh` makes the icons.
4. **Call your API.** In `lib/api.ts`, keep `ApiError`, `config`, `request` and `api`, and replace the types; in `queries.ts` and `query-keys.ts`, keep `pages`, `usePages` and the keys `config`, `wardCallback` and `me`. `me` must be a call that only an operator may make: its 403 shows `features/auth/no-access.tsx`, and a 401 on any call ends the session.
5. **Lay out the way around it**: routes in `router.tsx`, their groups and icons in `components/layout/nav.ts`, which the sidebar, the crumbs and the search all read, and what else the search finds in `command-menu.tsx`.
6. **Write the pages** in `src/features`. A list is a `PageHeader` and a `DataTable` in a `Card`; give the table its `error`, and it shows that in place of rows. A detail page is a `DetailHeader`, with `DetailHeaderSkeleton` while it loads so that the page has its `h1`, `DetailError` when it cannot be read, and `Section`s below. A form is a `FormDialog`, or a `FormSection` in `Settings` on a settings page. The overview is a `PageHeader` with its figures as `Counts`, then `overviewColumns`: what needs doing in `Todos` and the product's own list, and beside them the small `Picture` and a few facts. A button that sends something of its own does it through `useAction` of `lib/use-action`, so that a quick second click does not send it twice.
7. **Write the texts** in `src/locales/en.json` and `zh.json`: `nav.tagline`, `nav.groups`, `nav.pages`, `roles`, `login.title`, `login.unconfigured`, `noAccess`, `finder.pages` and your pages'. The rest of the frame's are in the package; TypeScript names a key that neither has.
8. **Register it at ward** as a public client with the console's address as its redirect URI, and put `issuer`, `client_id` and `server` in `public/config.json`, which is not in git.
9. **Check it**: `pnpm lint`, `pnpm test` and `pnpm build`; then every page in both languages and schemes at 1440, 1024 and 390 pixels, under the CSP of `deploy/nginx.conf.template`, with an API that fails, that is slow and that has nothing.

The colors come with the package: blue, unless the user picks another. A chart's own colors go in the console's `styles.css`, as weir's do.

## Moving a console to this look

For a console on the package as it was with tickets. Most of the look comes with the new commit; `tsc` finds what is left, and these are the replacements:

| Before | Now |
| --- | --- |
| `@import "@luminyra/theme/ticket.css"` | `@import "@luminyra/theme/console.css"` |
| `IdTicket` of `id-ticket` | `DetailHeader` of `detail-header`, with the same properties; `stub` is `avatar` |
| `IdTicketSkeleton` | `DetailHeaderSkeleton` |
| `<ErrorAlert>` alone in place of a detail page | `DetailError`, which keeps the page's heading |
| `<ErrorAlert className={passError}>` | `<ErrorAlert>`, or the `error` of `PassPage` |
| `Aside` | `Section` |
| `bg-field`, `text-on-field` and such | `bg-bar`, `text-on-bar`, `text-on-bar-muted` |
| `--console-pass`, and a `--lm-brand` of the console's own | None: remove them, so that all consoles have the same blue |

1. Write the overview anew: its `ticket`, `drawing` and `bg-ticket` have no replacement. Take ward's as the example, and show only what the API answers.
2. Leave `features/auth` alone otherwise. The language and scheme menus are in `PassPage`, and what is picked goes to ward and back by itself.
3. Search the code for `ticket`, `drawing`, `stub`, `rounded-2xl` and `rounded-3xl`: `tsc` does not see class names. Cards are `rounded-xl` and have a border, without a shadow.
4. Check it as in step 9 above.

## Motion

What appears fades in and moves a few pixels, in 120 to 200 milliseconds, by `transform` and `opacity` alone, so nothing around it shifts; a page never waits for it. All of it is in the shared parts, `styles.css` and `motion`, and none of it plays for people who ask for reduced motion. A console adds none of its own.

## Develop

```sh
pnpm install
pnpm dev            # the preview
pnpm lint
pnpm test           # logic, and that both languages have the same keys
pnpm build          # the preview, into dist/
pnpm exec playwright install chromium
pnpm test:browser   # the built preview: every page, axe, the CSP, the keyboard
```

A change here reaches a console when its `package.json` names a newer commit. To try one before that, set the dependency to `file:../../theme/console` for the time being, and do not commit it.

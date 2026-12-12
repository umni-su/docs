# AGENTS.md — UMNI Docs

VitePress 1.6.4 site for UMNI documentation. This repo contains docs, not
firmware or server code. Russian is the source language; English is a partial
translation that contains only translated pages (no fallback to Russian).

## Commands

```powershell
npm.cmd ci
npm.cmd run start
npm.cmd run typecheck
npm.cmd run build
npm.cmd run serve
npm.cmd run clear
```

- `npm run build` is the main verification: it builds `ru` and `en` and fails on
  dead links between pages.
- There is no test runner or linter. Do not invent one.
- On this Windows machine `npm.ps1` is blocked by ExecutionPolicy. Use
  `npm.cmd` in PowerShell.
- One dev server serves both locales: `/` is Russian, `/en/` is English. There
  is no `--locale` flag.
- `npm run build` and `npm run start` share `.vitepress/cache`. If the dev
  server starts showing a stale structure, stop it, run `npm.cmd run clear`, and
  start again.
- Files are UTF-8. PowerShell 5.1 `Get-Content` without `-Encoding UTF8` garbles
  Cyrillic; prefer the Read tool or pass the encoding explicitly.

## Layout

```text
.vitepress/config.ts          site config: base, rewrites, locales, nav, search
.vitepress/sidebar.ts         sidebar builder (front matter + _category_.json)
.vitepress/routes.ts          URL/rewrite map for docs and docs/en
.vitepress/brand.ts           name, URLs, logo paths, brand colors
.vitepress/theme/             theme entry, landing components, global styles
docs/                         canonical Russian content
docs/en/                      English translations only, not a copy of docs/
docs/public/img/              published images and diagrams
media-src/                    editable diagram sources; never published
scripts/                      small maintenance scripts
.github/                      CI, Pages deploy, PR template
```

Generated/ignored: `node_modules/`, `.vitepress/dist/`, `.vitepress/cache/`.
Never edit or commit them. Do not reintroduce `mkdocs.yml` or `site/`.

## Writing docs

- `docs/` is the source of truth for facts and wording. Fix Russian first, then
  update `docs/en/...` if the translation exists.
- Use stable English file names: the URL is derived from the file path. There is
  no `slug` front matter. `docs/umni-uni/build.md` is served at
  `/docs/umni-uni/build/`, so renaming a file changes its URL.
- Every heading needs an explicit ID in VitePress form:

  ```md
  ## Сборка {#build}
  ```

  The Docusaurus comment form `{/* #build */}` is rendered as plain text here
  and breaks anchor links.
- Admonitions use `::: warning Заголовок` with blank lines after the opening and
  before the closing `:::`. Types: `info`, `tip`, `warning`, `danger`,
  `details`. There is no `note` type; use `info`.
- Internal doc links must be absolute routes with a trailing slash
  (`/docs/umni-uni/build/`), not relative `./build.md`. VitePress appends
  `.html` to internal links without a trailing slash, which breaks them. Do not
  disable `ignoreDeadLinks`.
- Images: `![alt](/img/<section>/<page>/file.png)`, files live in
  `docs/public/img/...`.
- The build checks links between pages but does not validate `#anchors`. Keep
  explicit heading IDs and check anchor targets manually when you move content.
- Do not invent pins, API fields, versions, or build statuses. Verify against
  `C:\Develop\UMNI\Firmwares\umni-uni` (`README.md`, `AGENTS.md`, `configs/`,
  `main/Kconfig.projbuild`, `partitions.csv`).
- REST API routes are defined in `um_webserver_start()` in
  `components/um_webserver/um_webserver.c`; handler behavior lives in the same
  file and in `um_trust.c`. The old BookStack page is incomplete and partly
  outdated.
- Module pages live in `docs/umni-uni/modules/um-<name>.md`. Start from the
  component README and public header, then add the page to
  `docs/umni-uni/modules/index.md`.
- Profile status is volatile: `umni-c1`, `umni-c1-mini`, `umni-c1-v2` build;
  `umni-ot` and `umni-skud` do not. Re-check before changing the table.
- The firmware README can lag behind config. `sdkconfig.defaults` and
  `configs/sdkconfig.defaults.*` win over prose.

## Media and diagrams

Do not dump files into `docs/public/img/`. One page — one folder:

```text
docs/public/img/
  brand/                         # logo-light.svg, logo-dark.svg, favicon
  umni-uni/<page-slug>/
  umni-uni/_shared/              # only for files used by 2+ pages
  umni-uni-tool/<page-slug>/
  ecosystem/<page-slug>/
  devices/umni-c1/

media-src/
  fonts/
  umni-uni/<page-slug>/          # .drawio, .excalidraw, source SVG
  umni-uni-tool/<page-slug>/
```

- Names: `diagram-<topic>.svg`, `screenshot-<screen>.png`,
  `photo-<subject>.jpg`. Latin, kebab-case, no spaces or Cyrillic.
- Final diagrams are SVG in `docs/public/img/...`; editable sources live in
  `media-src/...`. `media-src/` is not published.
- Diagrams are SVG only. Mermaid is not installed; do not add it back for a
  single flowchart.
- SVG: `viewBox` required, text stays text, readable at 800 px. Brand accents:
  `#008DD2`, `#006AA1`, `#109EE3`.
- If using GardensC in a diagram, copy the font to `media-src/fonts/` and embed
  it; never reference `D:\UMNI\Posts`.
- No hotlinks to `docs.umni.su`, `D:\UMNI\Posts`, or `C:\Develop\...`. Copy the
  asset into the repo, compress it, add alt text and a caption.
- Every image needs a light/dark check if it has a transparent or dark
  background.

## Branding

- Change the logo, name, URLs, and colors in `.vitepress/brand.ts` first.
- CSS variables live in `.vitepress/theme/styles/umni.css`
  (`--vp-c-brand-*`); keep them in sync with `brand.colors`.
- `themeConfig.logo` sets `logo-light.svg` for light mode and `logo-dark.svg`
  for dark mode. The source logo is white, so the light variant is recolored to
  `#008DD2`.

## i18n

- Root locale is `ru`; `en` is built under `/en/`.
- Only translated pages live in `docs/en/`. There is no fallback: a page that is
  missing from `docs/en/` is not built and its `/en/...` URL returns 404.
- Links in English pages to untranslated sections must point to `/docs/...`
  (Russian). VitePress does not add the locale prefix to absolute links, so this
  works as written.
- Nav and sidebar labels for `en` are in `.vitepress/config.ts`
  (`locales.en.themeConfig`) and in `docs/en/**/_category_.json`. There is no
  translation-file generation step.
- Every English page shows a banner that the translation is incomplete
  (`.vitepress/theme/index.ts`, `doc-top` slot).
- Keep the same relative path and heading IDs in both locales.
- Do not machine-translate whole pages without editing. Do not translate code,
  API names, JSON fields, or commands.

## Source repositories (read-only)

- `C:\Develop\UMNI\Firmwares\umni-uni` — firmware. Read `README.md`,
  `AGENTS.md`, `configs/`, `components/um_*/README.md`.
- `C:\Develop\UMNI\Firmwares\umni-uni-frontend` — public name **umni-uni-tool**
  (Tauri + Vue 3 + Vuetify). Version source: `package.json`;
  `src-tauri/tauri.conf.json` reads it via `"version": "../package.json"`.
  Android release: `npm run android:apk` (split), `npm run android:apk:universal`,
  `npm run android:aab`. Artifacts land in
  `src-tauri/target/release/bundle/android/` as
  `umni-uni-tool_<version>_android_<abi>.(apk|aab)`. `arm64-v8a` and
  `armeabi-v7a` are released; do not document `x86`/`x86_64`.
- `C:\Develop\UMNI\Ecosystem\umni-ecosystem-backend` — FastAPI + SQLModel +
  PostgreSQL; read its `AGENTS.md`.
- `C:\Develop\UMNI\Ecosystem\umni-ecosystem-frontend` — Vue 3 + Vuetify.
- `C:\Develop\Projects\UMNI\umni-docs` — old MkDocs sources; use for migrating
  device pages and images, not as a factual source.
- `D:\UMNI\Posts` — articles and media; use only when the task is about posts.
  Blog is disabled in this repo for now.

Do not run builds or modify files in the source repos without a separate request.

## Git and PRs

- Branch: `docs/<topic>`, `i18n/<topic>`, `fix/<topic>`, `chore/<topic>`.
- Commit style: `docs(umni-uni): ...`, `i18n(en): ...`, `fix(devices): ...`.
- One PR — one logical change. Do not mix translation, new pages, and site
  refactoring.
- Before committing: `git status --short`, `npm.cmd run typecheck`,
  `npm.cmd run build`.
- CI runs `npm ci`, `npm run typecheck`, `npm run build` on Ubuntu. Pushes to
  `main` are deployed to GitHub Pages by `.github/workflows/deploy-pages.yml`.
- Do not add a blog, Algolia, or analytics unless asked.

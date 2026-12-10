# AGENTS.md — UMNI Docs

Docusaurus 3.10.2 site for UMNI documentation. This repo contains docs, not
firmware or server code. Russian is the source language; English is a partial
translation with fallback to Russian.

## Commands

```powershell
npm.cmd ci
npm.cmd run start -- --locale ru
npm.cmd run start -- --locale en
npm.cmd run typecheck
npm.cmd run build
npm.cmd run clear
npm.cmd run write-translations -- --locale en
```

- `npm run build` is the main verification: it builds `ru` and `en` and fails on
  broken links/anchors.
- There is no test runner or linter. Do not invent one.
- On this Windows machine `npm.ps1` is blocked by ExecutionPolicy. Use
  `npm.cmd` in PowerShell.
- Do not run `npm run build` while `npm run start` is running: both use
  `.docusaurus`. A build leaves the EN locale config (`baseUrl: /en/`) in that
  folder, and the running dev server then returns 404 for `/docs/...` and shows
  the EN shell. Stop the dev server before building, or use a separate worktree.
- The dev server runs one locale at a time. The locale dropdown only works in a
  production build (`npm run build` + `npm run serve`); in dev, `/en/` is not
  served by a RU `npm start`.
- Keep `mermaid` pinned to `11.17.2` for reproducibility. Mermaid 11 and 12 both
  crash on diagram hover with `tooltipElem.transition is not a function`; this
  is why `src/css/custom.css` disables pointer events on
  `.docusaurus-mermaid-container svg g.node`. Do not remove that rule unless
  you replace the Mermaid tooltip handling.
- Files are UTF-8. PowerShell 5.1 `Get-Content` without `-Encoding UTF8` garbles
  Cyrillic; prefer the Read tool or pass the encoding explicitly.

## Layout

```text
docs/                 canonical Russian content
i18n/en/              English translations only, not a full copy of docs/
src/config/brand.ts   name, URLs, logo paths, brand colors
src/css/custom.css    Infima variables and small global styles
src/pages/index.tsx   landing page (RU/EN copy selected by current locale)
static/img/           published images and diagrams
media-src/            editable diagram sources; never published
.github/              CI and PR template
```

Generated/ignored: `node_modules/`, `build/`, `.docusaurus/`, `.cache-loader/`.
Never edit or commit them. Do not reintroduce `mkdocs.yml` or `site/`.

## Writing docs

- `docs/` is the source of truth for facts and wording. Fix Russian first, then
  update `i18n/en/...` if the translation exists.
- Use stable English file names and `slug`s. Titles and body are Russian.
- Every heading needs an explicit ID in MDX comment form:

  ```md
  ## Сборка {/* #build */}
  ```

  The old `{#build}` form is not valid MDX here and fails the build.
- Admonitions use the Docusaurus v3 title form `:::warning[Заголовок]` and need
  blank lines after the opening and before the closing `:::`. The old
  `:::warning Заголовок` form renders as literal text.
- Internal doc links must be absolute routes (`/docs/umni-uni/build`), not
  relative `./build.md`. Relative links break in the English build when only
  part of the pages are translated.
- Images: `![alt](/img/<section>/<page>/file.png)`.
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

Do not dump files into `static/img/`. One page — one folder:

```text
static/img/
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
- Final diagrams are SVG in `static/img/...`; editable sources live in
  `media-src/...`. `media-src/` is not published.
- Complex/branded diagrams: SVG. Mermaid is only for simple flowcharts.
- SVG: `viewBox` required, text stays text, readable at 800 px. Brand accents:
  `#008DD2`, `#006AA1`, `#109EE3`.
- If using GardensC in a diagram, copy the font to `media-src/fonts/` and embed
  it; never reference `D:\UMNI\Posts`.
- No hotlinks to `docs.umni.su`, `D:\UMNI\Posts`, or `C:\Develop\...`. Copy the
  asset into the repo, compress it, add alt text and a caption.
- Every image needs a light/dark check if it has a transparent or dark
  background.

## Branding

- Change the logo, name, URLs, and colors in `src/config/brand.ts` first.
- CSS variables live in `src/css/custom.css`; keep them in sync with
  `brand.colors`.
- Navbar uses `logo-light.svg` for light mode and `logo-dark.svg` for dark mode.
  The source logo is white, so the light variant is recolored to `#008DD2`.

## i18n

- `defaultLocale` is `ru`; `en` is built under `/en/`.
- Only translated pages live in
  `i18n/en/docusaurus-plugin-content-docs/current/`. Missing pages fall back to
  Russian automatically.
- Keep the same `slug` and heading IDs in both locales.
- Navbar/footer strings: `i18n/en/docusaurus-theme-classic/*.json`.
- After changing navbar/footer/docs categories:
  `npm.cmd run write-translations -- --locale en`, then translate only
  `message` fields.
- Do not machine-translate whole pages without editing. Do not translate code,
  API names, JSON fields, or commands.

## Source repositories (read-only)

- `C:\Develop\UMNI\Firmwares\umni-uni` — firmware. Read `README.md`,
  `AGENTS.md`, `configs/`, `components/um_*/README.md`.
- `C:\Develop\UMNI\Firmwares\umni-uni-frontend` — public name **umni-uni-tool**
  (Tauri + Vue 3 + Vuetify).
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
- CI runs `npm ci`, `npm run typecheck`, `npm run build` on Ubuntu.
  Deployment is not configured yet.
- Do not add a blog, Algolia, analytics, or a deploy workflow unless asked.

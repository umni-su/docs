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
tools/                        media helpers (extract-altium.py, see tools/README.md)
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
  devices/umni-ot-01/
  devices/_shared/               # symbol-*.svg для схем подключения

media-src/
  fonts/
  symbols/                       # make-symbols.mjs -> devices/_shared/symbol-*.svg
  umni-uni/<page-slug>/          # .drawio, .excalidraw, source SVG
  umni-uni-tool/<page-slug>/
  devices/<device>/              # EasyEDA extractor, layout JSON, SVG generators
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

### Board and wiring diagrams

Board views and wiring diagrams are generated from source data, not drawn by
hand.

- Board geometry comes from the EasyEDA Standard project (read-only, outside the
  repo). Keep the chain: `media-src/devices/<device>/extract-easyeda.py` →
  `board-layout.json` → `make-board-svg.mjs` →
  `docs/public/img/devices/<device>/diagram-board.svg`. Wiring diagrams use the
  same pattern (`make-wiring-svg.mjs`).
- EasyEDA stores coordinates in 1/10 mil (0.254 mm). Convert to millimetres so
  `viewBox` equals the real board size: 1 unit = 1 mm, Y grows downwards.
- Draw the board as it sits in the case: control terminals on top, boiler
  terminals at the bottom. Take the outline, pad positions, rotations and
  silkscreen text from the project. Never invent parts, values or labels, and do
  not enlarge or redraw the logo.
- Base elements, calibrated on UM-OT-1, reuse them for other boards:

  | Element | How to draw |
  | --- | --- |
  | Outline | rect from the board outline (layer 10), corner `rx` 0.8, lighter rim 0.35 |
  | 5.08 terminal (KLS2-103) | body 10.35 mm deep from the edge, screws Ø3.24 at pad centres, wire slot at the outer edge, dividers halfway between screws — sort pad X before drawing them |
  | SOT-223 | three legs 1.2 mm, body 6.5 × 3.5, tab 2.5 × 1.4, pin-1 dot |
  | SOT-23 | body 1.3 × 2.9, the long side runs along the lead row |
  | 0805 resistor | body 1.6 × 1.2, dark `#262626` |
  | 0805 capacitor / LED | body 1.6 × 1.2, beige `#D8CBAE` |
  | MELF LL-34 | body 1.44 × 3.5, `rx` 0.35 |
  | Optocoupler SMD-4 | body 4.6 × 6.5, pads 1.5 × 3.0 |
  | MBS bridge | body 3.9 × 4.6 |
  | 2.54 pin header | round pads Ø1.57 with a 0.76 hole |
  | Silkscreen | centred on the pin, 1.2 mm at terminals, 0.8 mm at the header |

- Palette: board `#1E7B4A`, rim `#57B985`, terminal body `#37A26C`, metal
  `#C9D3CE`, dark body `#222222`, silk `#EAF6EE`.
- Silkscreen text must not touch pads or screws: keep at least 0.6 mm clearance.
  If an edge strip is too narrow, put the label beside the pad row, not on top of
  it (as with `12V VIN` on UMNI-C1).
- On UMNI-C1 the edge modules (power board, UMNI DIO MOD) plug into single-row
  2.54 mm headers — 1×8 and 1×20; both module boards are 55 mm long and centred
  on the board's short side. Terminal names live in `board-labels.json`, not in
  the generator.
- Wiring diagrams are blocks, not a board render: controller on top, adapter in
  the middle, boiler and power below. Terminal meaning (UM-OT-1 manual plus the
  silkscreen): `IN` is RX and takes the controller `TX`; `OUT` is TX and feeds
  the controller `RX`; `GND` is the power minus and must be common with the
  controller; `VIN` is 3.3–12 V DC; `OT1`/`OT2` are the boiler bus and polarity
  does not matter.
- Before committing, render the SVG to a PNG with headless Edge and look at it
  (`msedge --headless=new --screenshot=<png> file:///<svg>`). The drawing must
  stay readable at 800 px.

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
- GitHub Pages source must stay **GitHub Actions**. The legacy "Deploy from a
  branch" mode runs a Jekyll build that finishes after ours and overwrites the
  site with a blank page. See `docs/contributing/deploy-pages.md`.
- Do not add a blog, Algolia, or analytics unless asked.

# Как помочь с документацией UMNI

Спасибо за интерес! Документация — это обычный Markdown-репозиторий на
Docusaurus. Код прошивки и сервера живёт отдельно.

## Быстрый старт

```powershell
git clone https://github.com/umni-su/docs.git
cd docs
npm.cmd ci
npm.cmd run start -- --locale ru
```

Сайт откроется на <http://localhost:3000/>. Для английской версии:

```powershell
npm.cmd run start -- --locale en
```

## Что можно сделать

- Исправить опечатку или неточность.
- Дописать страницу по UMNI Uni, UMNI UNI TOOL или экосистеме.
- Добавить схему или скриншот по правилам из
  [`docs/contributing/media-and-diagrams.md`](./docs/contributing/media-and-diagrams.md).
- Перевести страницу на английский.
- Улучшить инструкцию для контрибьюторов.

Большую правку лучше сначала обсудить в issue.

## Перед PR

```powershell
npm.cmd run typecheck
npm.cmd run build
```

Сборка должна проходить для `ru` и `en`. Она проверяет ссылки и якоря.

## Ветки и коммиты

- `docs/<topic>` — документация;
- `i18n/<topic>` — перевод;
- `fix/<topic>` — исправление;
- `chore/<topic>` — инфраструктура.

Примеры сообщений:

```text
docs(umni-uni): уточнить сброс sdkconfig
i18n(en): перевести страницу сборки
fix(devices): исправить схему клемм
```

## Правила

- Русский — основной язык. Английский перевод — в `i18n/en/`.
- Внутренние ссылки — абсолютные маршруты `/docs/...`, не `./file.md`.
- Заголовки — с явными ID в форме `## Заголовок {/* #id */}`.
- Не выдумывайте пины, API и версии: сверяйтесь с исходниками.
- Медиа кладите в `static/img/<section>/<page>/`, исходники — в `media-src/`.
- Не коммитьте `build/`, `.docusaurus/`, `node_modules/`.

Подробности — в [руководстве для контрибьюторов](./docs/contributing/index.md).

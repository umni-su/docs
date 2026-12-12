---
title: Публикация сайта
sidebar_label: Публикация
sidebar_position: 6
description: "Как docs.umni.su собирается и публикуется на GitHub Pages и что делать, если вместо документации открывается пустая страница."
---

Сайт собирается VitePress и публикуется на GitHub Pages из папки
`.vitepress/dist`. Деплой запускается сам на каждый пуш в `main`.

## Как это работает {#how}

1. `.github/workflows/deploy-pages.yml` собирает сайт: `npm ci`,
   `npm run typecheck`, `npm run build`.
2. Папка `.vitepress/dist` уходит артефактом в `actions/upload-pages-artifact`.
3. `actions/deploy-pages` публикует артефакт по адресу `https://docs.umni.su`.

Ручной запуск: Actions → **Docs Pages** → **Run workflow**, ветка `main`.

::: danger Источник Pages — только GitHub Actions

В Settings → Pages → **Build and deployment → Source** должно стоять
**GitHub Actions**. Режим «Deploy from a branch» дополнительно включает
встроенный Jekyll. Он запускается на тот же пуш, отрабатывает позже нашего
деплоя и перезаписывает сайт: вместо VitePress открывается тема GitHub Pages с
единственной ссылкой `docs`, а в HTML видно сырой `index.md`.

:::

## Если сайт пустой {#blank}

Порядок проверки:

1. **Actions.** На один коммит в `main` должно быть два запуска — `Docs CI` и
   `Docs Pages`. Если среди них есть `pages build and deployment`, сработал
   Jekyll, смотрите блок выше.
2. **HTML.** В исходнике страницы ищем
   `<meta name="generator" content="Jekyll` и `assets/css/style.css?v=<sha>`.
   Если они есть, сайт собран не нами.
3. **Артефакт.** У успешного `Docs Pages` в шаге `Deploy to GitHub Pages` есть
   URL деплоя — по нему открывается та же версия, что и на домене.
4. **База.** Если 404 на всех страницах, проверьте `base` в
   `.vitepress/config.ts`: по умолчанию `/`. Переменные `DOCS_URL` и
   `DOCS_BASE_URL` нужны только для временного поддомена.

## Лечение {#fix}

1. Settings → Pages → Source: **GitHub Actions**. Это отключает встроенный
   Jekyll-билд.
2. Actions → **Docs Pages** → **Run workflow**, ветка `main`.
3. Прогнать смоук-тест:

   - `/` — лендинг;
   - `/docs/intro/` — введение;
   - `/docs/umni-uni/` — раздел прошивки;
   - `/docs/devices/umni-c1/` — контроллер УМНЫЙ К1;
   - `/docs/devices/umni-ot-01/` — адаптер UM-OT-1;
   - `/books/umnyi-ot-01/page/instrukciia-po-podkliuceniiu` — редирект со
     старой ссылки BookStack.

4. Домен `docs.umni.su` при смене источника сохраняется, но проверьте галочку
   **Enforce HTTPS**: без неё в HTML остаётся `http://`.

## Ветки {#branches}

Сайт строится из `main`. Ветка `gh-pages` осталась от прежней публикации, её
удалили — не возвращайте её вручную. Если нужен предпросмотр изменений, проще
поднять локальный сервер (`npm run start`) или временно поменять `DOCS_URL` и
`DOCS_BASE_URL` для поддомена.

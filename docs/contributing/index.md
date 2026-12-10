---
title: Как помочь с документацией
sidebar_label: Обзор
sidebar_position: 1
slug: /contributing
description: "Как устроен репозиторий документации UMNI и как отправить pull request."
---

Документация — обычный git-репозиторий с Docusaurus. Здесь нет сборки прошивки
и серверного кода: только Markdown, настройки сайта и медиа.

## Что можно улучшить {/* #tasks */}

- Исправить опечатку или неточность.
- Дописать раздел по UMNI Uni, UMNI UNI TOOL или экосистеме.
- Добавить схему, скриншот или разрез подключения.
- Перевести страницу на английский.
- Улучшить инструкцию по локальному запуску.

Если правка большая, сначала создайте issue и опишите план. Так не придётся
переделывать текст после ревью.

## Структура репозитория {/* #structure */}

```text
docs/                 русская документация — источник истины
i18n/en/              английские переводы
src/config/brand.ts   название, ссылки, логотипы, цвета
src/css/custom.css    CSS-переменные и небольшие стили
static/img/           опубликованные картинки и схемы
media-src/            редактируемые исходники схем, не публикуется
.github/              CI и шаблон pull request
```

Подробности — в разделах:

- [Локальный запуск](/docs/contributing/local-development)
- [Как писать страницы](/docs/contributing/writing-docs)
- [Медиа и схемы](/docs/contributing/media-and-diagrams)
- [Переводы](/docs/contributing/translations)
- [Pull request](/docs/contributing/pull-requests)

## Быстрый старт {/* #quickstart */}

```powershell
git clone https://github.com/umni-su/docs.git
cd docs
npm.cmd ci
npm.cmd run start -- --locale ru
```

Сайт откроется на `http://localhost:3000/`. Для английской версии:

```powershell
npm.cmd run start -- --locale en
```

Перед отправкой PR обязательно:

```powershell
npm.cmd run typecheck
npm.cmd run build
```

`npm run build` собирает обе локали и падает на битых ссылках и якорях. Это
основная проверка репозитория; отдельных тестов и линтера здесь нет.

:::tip[Windows]

Если PowerShell блокирует `npm.ps1`, используйте `npm.cmd` — так команды
работают без изменения ExecutionPolicy.

:::

---
title: Как помочь с документацией
sidebar_label: Обзор
sidebar_position: 1
description: "Как устроен репозиторий документации UMNI и как отправить pull request."
---

Документация — обычный git-репозиторий с VitePress. Здесь нет сборки прошивки
и серверного кода: только Markdown, настройки сайта и медиа.

## Что можно улучшить {#tasks}

- Исправить опечатку или неточность.
- Дописать раздел по UMNI Uni, UMNI UNI TOOL или экосистеме.
- Добавить схему, скриншот или разрез подключения.
- Перевести страницу на английский.
- Улучшить инструкцию по локальному запуску.

Если правка большая, сначала создайте issue и опишите план. Так не придётся
переделывать текст после ревью.

## Структура репозитория {#structure}

```text
docs/                 русская документация — источник истины
docs/en/              английские переводы (только готовые страницы)
docs/public/img/      опубликованные картинки и схемы
media-src/            редактируемые исходники схем, не публикуется
.vitepress/           конфиг сайта, сайдбар, тема и стили
.github/              CI и шаблон pull request
```

Подробности — в разделах:

- [Локальный запуск](/docs/contributing/local-development/)
- [Как писать страницы](/docs/contributing/writing-docs/)
- [Медиа и схемы](/docs/contributing/media-and-diagrams/)
- [Переводы](/docs/contributing/translations/)
- [Pull request](/docs/contributing/pull-requests/)

## Быстрый старт {#quickstart}

```powershell
git clone https://github.com/umni-su/docs.git
cd docs
npm.cmd ci
npm.cmd run start
```

Сайт откроется на `http://localhost:3000/`. Один dev-сервер отдаёт обе локали:
русскую на `/` и английскую на `/en/`.

Перед отправкой PR обязательно:

```powershell
npm.cmd run typecheck
npm.cmd run build
```

`npm run build` собирает обе локали и падает на битых ссылках. Это основная
проверка репозитория; отдельных тестов и линтера здесь нет.

::: tip Windows

Если PowerShell блокирует `npm.ps1`, используйте `npm.cmd` — так команды
работают без изменения ExecutionPolicy.

:::

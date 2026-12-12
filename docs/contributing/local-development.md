---
title: Локальный запуск
sidebar_label: Локальный запуск
sidebar_position: 2
description: "Как запустить документацию UMNI локально и какие команды использовать."
---

## Требования {#requirements}

- Node.js 20 или новее. Локально проверено на Node 24.
- npm (идёт вместе с Node.js).
- Git.

## Установка {#install}

```powershell
git clone https://github.com/umni-su/docs.git
cd docs
npm.cmd ci
```

`npm ci` ставит зависимости строго по `package-lock.json`. Не заменяйте его на
`npm install` без необходимости: это может обновить lock-файл.

## Запуск {#start}

```powershell
npm.cmd run start
```

Сайт доступен на `http://localhost:3000/`. VitePress запускает один сервер для
всех локалей: русская версия на `/`, английская на `/en/`, переключатель языка
работает сразу, без перезапуска и без production-сборки.

Если порт занят:

```powershell
npm.cmd run start -- --port 3001
```

## Проверки {#checks}

```powershell
npm.cmd run typecheck   # типы конфига и генератора сайдбара
npm.cmd run build       # production-сборка ru + en
npm.cmd run serve       # посмотреть собранный сайт
```

`npm run build` — главная проверка. Она собирает обе локали и падает, если
внутренняя ссылка ведёт на несуществующую страницу. Если сборка упала, в
сообщении указаны ссылка и файл.

## Очистка кэша {#clear}

```powershell
npm.cmd run clear
```

Удаляет `.vitepress/cache` и `.vitepress/dist`. Помогает, если после
переименования файлов сайт показывает старую структуру.

## Типичные проблемы {#troubleshooting}

| Проблема | Решение |
| --- | --- |
| `npm.ps1 cannot be loaded` | Используйте `npm.cmd` |
| Порт 3000 занят | `npm.cmd run start -- --port 3001` |
| Старая версия страницы | `npm.cmd run clear` и перезапуск |
| Не находится модуль | Удалите `node_modules` и выполните `npm.cmd ci` |
| Сборка падает на ссылке | Исправьте путь; не отключайте `ignoreDeadLinks` |
| Страница не появилась в меню | Проверьте `sidebar_position` и `_category_.json` |

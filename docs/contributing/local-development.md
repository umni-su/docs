---
title: Локальный запуск
sidebar_label: Локальный запуск
sidebar_position: 2
description: "Как запустить документацию UMNI локально и какие команды использовать."
---

## Требования {/* #requirements */}

- Node.js 20 или новее. Локально проверено на Node 24.
- npm (идёт вместе с Node.js).
- Git.

## Установка {/* #install */}

```powershell
git clone https://github.com/umni-su/docs.git
cd docs
npm.cmd ci
```

`npm ci` ставит зависимости строго по `package-lock.json`. Не заменяйте его на
`npm install` без необходимости: это может обновить lock-файл.

## Запуск {/* #start */}

```powershell
# русская версия
npm.cmd run start -- --locale ru

# английская версия
npm.cmd run start -- --locale en
```

Docusaurus не запускает обе локали одновременно: каждая локаль — отдельное
приложение. Для переключения остановите сервер и запустите с другим `--locale`.

Сайт по умолчанию доступен на `http://localhost:3000/`.

## Проверки {/* #checks */}

```powershell
npm.cmd run typecheck   # TypeScript
npm.cmd run build       # production-сборка ru + en
npm.cmd run serve       # посмотреть собранный сайт
```

`npm run build` — главная проверка. Она валидирует ссылки, якоря и собирает обе
локали. Если сборка падает, читайте сообщение: обычно там указан файл и строка.

## Очистка кэша {/* #clear */}

```powershell
npm.cmd run clear
```

Удаляет `.docusaurus` и кэш сборки. Помогает, если после переименования файлов
сайт показывает старую структуру.

## Типичные проблемы {/* #troubleshooting */}

| Проблема | Решение |
| --- | --- |
| `npm.ps1 cannot be loaded` | Используйте `npm.cmd` |
| Порт 3000 занят | `npm.cmd run start -- --locale ru --port 3001` |
| Старая версия страницы | `npm.cmd run clear` и перезапуск |
| Не находится модуль | Удалите `node_modules` и выполните `npm.cmd ci` |
| Сборка падает на ссылке | Исправьте путь; не отключайте `onBrokenLinks` |

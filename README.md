# UMNI Docs

Документация UMNI на VitePress: прошивка [UMNI Uni](https://github.com/umni-su/umni-uni),
приложение [UMNI UNI TOOL](https://github.com/umni-su/umni-uni-tool) и экосистема
«Умный Сервер».

- Сайт: <https://docs.umni.su>
- Русская документация: `docs/`
- Английская версия: `docs/en/` (только переведённые страницы)

## Локальный запуск

```powershell
npm.cmd ci
npm.cmd run start
```

Один dev-сервер отдаёт обе локали: русская — на `/`, английская — на `/en/`.
Сайт открывается на <http://localhost:3000/>.

## Проверки

```powershell
npm.cmd run typecheck
npm.cmd run build
```

`npm run build` собирает обе локали и падает на битых ссылках.

## Как помочь

См. [CONTRIBUTING.md](./CONTRIBUTING.md) и раздел
[«Разработчикам»](https://docs.umni.su/docs/contributing/). Коротко:

1. Форкните репозиторий и создайте ветку.
2. Исправьте или допишите страницу в `docs/`.
3. Прогоните `npm.cmd run build`.
4. Откройте pull request.

Правила для агентов и автоматических правок — в [AGENTS.md](./AGENTS.md).

## Структура

```text
docs/                 русская документация
docs/en/              английские переводы
docs/public/img/      опубликованные картинки и схемы
.vitepress/           конфиг, сайдбар, тема и бренд
media-src/            редактируемые исходники схем
```

## Лицензия

Лицензия на тексты и медиа пока не выбрана. Не добавляйте чужой контент без
проверки прав.

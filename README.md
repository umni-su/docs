# UMNI Docs

Документация UMNI на Docusaurus: прошивка [UMNI Uni](https://github.com/umni-su/umni-uni),
приложение [UMNI UNI TOOL](https://github.com/umni-su/umni-uni-tool) и экосистема
«Умный Сервер».

- Сайт: <https://docs.umni.su>
- Русская документация: `docs/`
- Английская версия: `i18n/en/` (частичный перевод с fallback на русский)

## Локальный запуск

```powershell
npm.cmd ci
npm.cmd run start -- --locale ru
```

Английская версия:

```powershell
npm.cmd run start -- --locale en
```

## Проверки

```powershell
npm.cmd run typecheck
npm.cmd run build
```

`npm run build` собирает обе локали и падает на битых ссылках и якорях.

## Как помочь

См. [CONTRIBUTING.md](./CONTRIBUTING.md) и раздел
[«Разработчикам»](https://docs.umni.su/docs/contributing). Коротко:

1. Форкните репозиторий и создайте ветку.
2. Исправьте или допишите страницу в `docs/`.
3. Прогоните `npm.cmd run build`.
4. Откройте pull request.

Правила для агентов и автоматических правок — в [AGENTS.md](./AGENTS.md).

## Структура

```text
docs/                 русская документация
i18n/en/              английские переводы
src/config/brand.ts   бренд: название, ссылки, логотипы, цвета
src/css/custom.css    CSS-переменные
static/img/           опубликованные картинки и схемы
media-src/            редактируемые исходники схем
```

## Лицензия

Лицензия на тексты и медиа пока не выбрана. Не добавляйте чужой контент без
проверки прав.

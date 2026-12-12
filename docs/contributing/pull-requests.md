---
title: Pull request
sidebar_label: Pull request
sidebar_position: 6
description: "Как подготовить и отправить pull request в документацию UMNI."
---

## Ветка и коммит {#branch}

```powershell
git checkout -b docs/umni-uni-flashing
```

Имена веток:

- `docs/<topic>` — правка документации;
- `i18n/<topic>` — перевод;
- `fix/<topic>` — исправление ошибки;
- `chore/<topic>` — инфраструктура.

Стиль сообщений:

```text
docs(umni-uni): уточнить сброс sdkconfig
i18n(en): перевести страницу сборки
fix(devices): исправить схему клемм
```

Один PR — одна логическая правка. Не смешивайте перевод, новую страницу и
рефакторинг сайта.

## Перед отправкой {#before}

```powershell
git status --short
npm.cmd run typecheck
npm.cmd run build
```

Проверьте:

- [ ] Нет случайных `.vitepress/dist/`, `.vitepress/cache/`, `node_modules/`.
- [ ] Нет файлов из `D:\UMNI\Posts` или других внешних каталогов.
- [ ] Все картинки лежат в `docs/public/img/<section>/<page>/`.
- [ ] Ссылки ведут на существующие страницы и заканчиваются слешем.
- [ ] У заголовков есть явные ID.
- [ ] Факты сверены с `configs/`, `main/Kconfig.projbuild` или README компонента.
- [ ] Если меняли русскую страницу, подумали, нужен ли перевод.
- [ ] `npm.cmd run build` проходит.

## Что написать в PR {#description}

- Что изменилось и зачем.
- Какие источники использовали.
- Какие страницы затронуты.
- Что проверили: `typecheck`, `build`, локальный просмотр.
- Если перевод неполный — какие страницы остались на русском.

Шаблон PR находится в `.github/PULL_REQUEST_TEMPLATE.md`.

## Ревью {#review}

Ревьюер проверяет:

- факты и ссылки;
- соответствие стилю;
- структуру медиа;
- отсутствие выдуманных возможностей;
- сборку.

Замечания можно исправлять новыми коммитами в той же ветке. После мержа ветку
можно удалить.

## CI {#ci}

GitHub Actions запускает `npm ci`, `npm run typecheck` и `npm run build` на
каждый push и pull request. Красный CI — блокер для мержа. После мержа в `main`
workflow `Docs Pages` собирает сайт и публикует его на GitHub Pages.

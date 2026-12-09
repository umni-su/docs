---
title: Экосистема «Умный Сервер»
sidebar_label: Обзор
sidebar_position: 1
slug: /ecosystem
description: "Серверная часть UMNI: контроллеры, автоматизации, уведомления и веб-интерфейс."
---

«Умный Сервер» — серверная часть UMNI. Он объединяет контроллеры, датчики и
сценарии автоматизации в одну систему.

## Из чего состоит {/* #components */}

| Часть | Стек | Репозиторий |
| --- | --- | --- |
| Backend | Python, FastAPI, SQLModel, PostgreSQL | [umni-ecosystem-backend](https://github.com/umni-su/umni-ecosystem-backend) |
| Frontend | Vue 3, Vuetify, Vuex, Vite | [umni-ecosystem-frontend](https://github.com/umni-su/umni-ecosystem-frontend) |

Backend — самостоятельный сервис. Frontend — отдельный репозиторий, не подмодуль
backend. Не путайте его с [UMNI UNI TOOL](/docs/umni-uni-tool): это разные
приложения.

## Что делает сервер {/* #features */}

- Подключает контроллеры UMNI и получает их состояние.
- Хранит настройки, события и историю.
- Выполняет автоматизации и сценарии.
- Отправляет уведомления.
- Даёт веб-интерфейс для управления.
- Поддерживает доверенное управление между устройствами.

Часть возможностей ещё в разработке: интеграции RF433/Zigbee/Tuya, видеоаналитика
и отдельные сервисы. Проверяйте статус в README backend и frontend, а не в
старых статьях.

## Как устроен backend {/* #backend */}

- Точка входа — `main.py`.
- API отдаётся под `/api`; настройки — в `env_config/.env`
  (не в корневом `.env`).
- Миграции выполняются только при `APP_MODE=production`; в `development` они
  молча пропускаются.
- Для PostgreSQL используется URL с явным `postgresql+psycopg2`, иначе
  SQLAlchemy может выбрать неподходящий драйвер.

Эти детали важны при развёртывании и отладке. Подробности — в
[AGENTS.md backend](https://github.com/umni-su/umni-ecosystem-backend/blob/main/AGENTS.md).

## Развёртывание {/* #deploy */}

Готовые Docker-образы и инструкции по запуску публикуются в репозиториях
backend и frontend. Для production нужны:

- PostgreSQL;
- файл настроек `env_config/.env`;
- доступ контроллеров до сервера по HTTP;
- reverse proxy, если сервер опубликован в интернет.

:::warning[Не используйте root-доступ без необходимости]

Сервер хранит токены и настройки устройств. Ограничьте доступ к API, используйте
HTTPS на внешнем контуре и не публикуйте PostgreSQL наружу.

:::

## Документация по API {/* #api */}

REST API контроллера (не сервера) описан в разделе прошивки. Авторизация —
Bearer-токен или доверенное управление `um_trust`. Для серверного API смотрите
OpenAPI/Swagger, который backend отдаёт при запуске, и README репозитория.

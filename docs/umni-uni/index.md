---
title: Прошивка UMNI Uni
sidebar_label: Обзор
sidebar_position: 1
slug: /umni-uni
description: "Единая прошивка UMNI Uni для контроллеров UMNI на ESP32 — возможности, профили и карта документации."
---

**UMNI Uni** — единая прошивка для линейки контроллеров UMNI. Один и тот же код
собирается под разные устройства с помощью профилей в `configs/`.

- Целевой чип: классический **ESP32**, 4 МБ flash.
- Среда: **ESP-IDF 6.0+**. Проверено на 6.1.1.
- Точка входа: `main/main.c`, настройки — `main/Kconfig.projbuild`.
- Исходники: [github.com/umni-su/umni-uni](https://github.com/umni-su/umni-uni).

## Что умеет прошивка {/* #features */}

Состав функций зависит от профиля устройства. В полной конфигурации `umni-c1` есть:

- Ethernet (W5500 по SPI) и Wi-Fi;
- веб-сервер с REST API, SSE и OTA;
- дискретные входы и выходы на PCF8574;
- открытые коллекторы, зуммер и вход тревоги;
- OpenTherm для газовых котлов;
- 1-Wire (DS18B20), NTC-термисторы и аналоговые входы;
- RF433, автоматизации, cron и журнал событий;
- доверенное управление `um_trust` с HMAC и вебхуки.

## Профили устройств {/* #profiles */}

| Профиль | Назначение | Состояние |
| --- | --- | --- |
| `umni-c1` | Полная конфигурация: Ethernet + Wi-Fi, 2 OC, 6 входов / 8 выходов, OpenTherm, 1-Wire, NTC, AI, RF433 | Собирается |
| `umni-c1-mini` | Урезанная C1: 2 входа / 4 выхода, без OC, alarm и AI | Собирается |
| `umni-c1-v2` | Ревизия C1: другой I2C/SPI, 1 OC | Собирается |
| `umni-ot` | Профиль-заготовка | Не собирается: пустой профиль |
| `umni-skud` | Профиль для СКУД | Нет файла профиля |

Подробности, распиновка и матрица функций — в разделе
[Профили устройств](/docs/umni-uni/profiles). Статусы проверены 07.12.2026 на ESP-IDF 6.1.1;
если сомневаетесь, соберите профиль сами и сверьтесь с `configs/`.

## Карта раздела {/* #map */}

- [Требования](/docs/umni-uni/requirements) — что установить до первой сборки.
- [Сборка](/docs/umni-uni/build) — `set-target`, dev/prod, `release.py`.
- [Прошивка и OTA](/docs/umni-uni/flashing) — USB, полное стирание, обновление по воздуху.
- [Профили устройств](/docs/umni-uni/profiles) — функции, пины, размеры образов.
- [Конфигурация](/docs/umni-uni/configuration) — `Kconfig`, порядок defaults, разметка flash.
- [Устройство прошивки](/docs/umni-uni/architecture) — компоненты и порядок инициализации.
- [REST API](/docs/umni-uni/rest-api) — авторизация, формат ответов и все эндпоинты.
- [Модули прошивки](/docs/umni-uni/modules) — справочник по компонентам, начиная с OpenTherm.
- [Известные проблемы](/docs/umni-uni/troubleshooting) — проверенные грабли.

:::warning Документация и код
README прошивки может отставать от `configs/` и `AGENTS.md`. Для этой документации
источник истины — актуальные `sdkconfig.defaults`, `configs/sdkconfig.defaults.*`,
`main/Kconfig.projbuild` и `partitions.csv`.
:::

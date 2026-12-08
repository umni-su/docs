---
title: Модули прошивки
sidebar_label: Обзор модулей
sidebar_position: 1
slug: /umni-uni/modules
description: "Справочник по компонентам UMNI Uni: назначение, зависимости и документация."
---

Каждый модуль UMNI Uni — отдельный компонент `components/um_*` со своим
`CMakeLists.txt`, `idf_component.yml`, публичным заголовком и README. Здесь
собраны пользовательские и разработческие страницы по модулям.

## Документированные модули {/* #documented */}

| Модуль | Что делает | Статус страницы |
| --- | --- | --- |
| [`um_opentherm`](./um-opentherm.md) | Управление котлом по OpenTherm/Plus | Готово |
| `um_webserver` | REST API, OTA, SSE | Описан в [REST API](/docs/umni-uni/rest-api) |
| `um_automations` | Правила автоматизации | Кратко в [REST API](/docs/umni-uni/rest-api) |
| `um_cron` | Расписания после NTP | Кратко в [REST API](/docs/umni-uni/rest-api) |
| `um_consts` | Именованные константы для правил | См. [REST API](/docs/umni-uni/rest-api#consts) |
| `um_trust` | Доверенное управление и сопряжение | См. [um_trust](/docs/umni-uni/rest-api#trust) |
| `um_log` | Журнал событий и `/api/log` | См. [REST API](/docs/umni-uni/rest-api#log) |

Остальные компоненты (`um_dio`, `um_adc`, `um_ntc`, `um_onewire`, `um_rf433`,
`um_network`, `um_wifi`, `um_ethernet`, `um_sockets`, `um_webhooks`,
`um_opencollectors`, `um_buzzer`, `um_alarm`, `um_storage`, `um_nvs`,
`um_capabilities`, `um_events`, `um_helpers`) пока описаны в своих README и в
разделе [Устройство прошивки](/docs/umni-uni/architecture).

## Как добавить страницу модуля {/* #add-page */}

1. Создайте `docs/umni-uni/modules/um-<name>.md`.
2. Возьмите факты из `components/um_<name>/README.md`, публичного заголовка и
   исходников.
3. Добавьте ссылку в таблицу выше и в карту раздела
   [UMNI Uni](/docs/umni-uni).
4. Проверьте, что примеры JSON соответствуют текущему коду, а не старым
   статьям.

:::warning Исходники — источник истины
README компонента может отставать от кода. Если страница и код расходятся,
прав код; обновите страницу и, при необходимости, README компонента.
:::

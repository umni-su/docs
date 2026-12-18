---
title: Модули прошивки
sidebar_label: Обзор модулей
sidebar_position: 1
description: "Справочник по компонентам UMNI Uni: назначение, зависимости и документация."
---

Каждый модуль UMNI Uni — отдельный компонент `components/um_*` со своим
`CMakeLists.txt`, `idf_component.yml`, публичным заголовком и README. Здесь
собраны страницы по всем компонентам, у которых есть README.

## Ядро {#core}

| Модуль | Что делает |
| --- | --- |
| [`um_events`](/docs/umni-uni/modules/um-events/) | Шина событий `UMNI_EVENT_*` |
| [`um_capabilities`](/docs/umni-uni/modules/um-capabilities/) | Реестр возможностей устройства |
| [`um_nvs`](/docs/umni-uni/modules/um-nvs/) | Настройки в NVS |
| [`um_storage`](/docs/umni-uni/modules/um-storage/) | Монтирование SPIFFS и файлы |
| [`um_store`](/docs/umni-uni/modules/um-store/) | Кольцевой буфер значений |
| [`um_consts`](/docs/umni-uni/modules/um-consts/) | Именованные константы |
| [`um_log`](/docs/umni-uni/modules/um-log/) | RAM-журнал событий и `/api/log` |
| [`um_backup`](/docs/umni-uni/modules/um-backup/) | Бэкап и восстановление `/spiffs` по REST |

## Сеть и безопасность {#network}

| Модуль | Что делает |
| --- | --- |
| [`um_wifi`](/docs/umni-uni/modules/um-wifi/) | STA, AP и AP+STA |
| [`um_ethernet`](/docs/umni-uni/modules/um-ethernet/) | W5500 по SPI |
| [`um_sockets`](/docs/umni-uni/modules/um-sockets/) | UDP syslog и mDNS-резолв |
| [`um_webhooks`](/docs/umni-uni/modules/um-webhooks/) | HTTP/HTTPS-вебхуки |
| [`um_trust`](/docs/umni-uni/modules/um-trust/) | Сопряжение и HMAC между устройствами |
| [`um_webserver`](/docs/umni-uni/modules/um-webserver/) | REST API, OTA и обработчики |
| [`um_peer_events`](/docs/umni-uni/modules/um-peer-events/) | Подписанные UDP-события peer-ов |

## Входы и выходы {#io}

| Модуль | Что делает |
| --- | --- |
| [`um_dio`](/docs/umni-uni/modules/um-dio/) | 6 входов и 8 выходов на PCF8574 |
| [`um_opencollectors`](/docs/umni-uni/modules/um-opencollectors/) | Выходы OC1/OC2 |
| [`um_buzzer`](/docs/umni-uni/modules/um-buzzer/) | Зуммер и шаблоны бипов |
| [`um_alarm`](/docs/umni-uni/modules/um-alarm/) | Вход тревоги с прерыванием |

## Датчики {#sensors}

| Модуль | Что делает |
| --- | --- |
| [`um_adc`](/docs/umni-uni/modules/um-adc/) | Аналоговые входы AI1/AI2 |
| [`um_ntc`](/docs/umni-uni/modules/um-ntc/) | NTC-термисторы |
| [`um_onewire`](/docs/umni-uni/modules/um-onewire/) | 1-Wire и DS18B20 |
| [`um_rf433`](/docs/umni-uni/modules/um-rf433/) | Приёмник 433 МГц |
| [`um_access`](/docs/umni-uni/modules/um-access/) | СКУД: Wiegand/Dallas, банки ключей, оффлайн-журнал |

## Управление {#control}

| Модуль | Что делает |
| --- | --- |
| [`um_opentherm`](/docs/umni-uni/modules/um-opentherm/) | Управление котлом по OpenTherm/Plus |
| [`um_automations`](/docs/umni-uni/modules/um-automations/) | Правила `if`/`then`/`else` |
| [`um_cron`](/docs/umni-uni/modules/um-cron/) | Расписания после NTP |
| [`um_dashboard`](/docs/umni-uni/modules/um-dashboard/) | Пользовательские страницы с виджетами поверх констант и котла |

## REST API {#rest}

Многие модули отдают данные через `um_webserver`. Общий формат запросов,
авторизация и полный список эндпоинтов — в разделе
[REST API](/docs/umni-uni/rest-api/).

## Как добавить страницу модуля {#add-page}

1. Создайте `docs/umni-uni/modules/um-<name>.md`.
2. Возьмите факты из `components/um_<name>/README.md`, публичного заголовка и
   исходников.
3. Добавьте ссылку в таблицу выше и в карту раздела
   [UMNI Uni](/docs/umni-uni/).
4. Проверьте, что примеры JSON соответствуют текущему коду, а не старым
   статьям.

::: warning Исходники — источник истины

README компонента может отставать от кода. Если страница и код расходятся,
прав код; обновите страницу и, при необходимости, README компонента.

:::

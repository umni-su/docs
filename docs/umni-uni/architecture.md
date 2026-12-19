---
title: Устройство прошивки
sidebar_label: Устройство прошивки
sidebar_position: 7
description: "Компоненты UMNI Uni, шина событий, хранение настроек и порядок инициализации."
---

Материал для тех, кто меняет прошивку. Пользовательские инструкции — в соседних
разделах.

## Компоненты {#components}

Каждый модуль — отдельный компонент `components/um_*` со своим `CMakeLists.txt`,
`idf_component.yml`, `include/` и README.

| Компонент | Роль |
| --- | --- |
| [`um_events`](/docs/umni-uni/modules/um-events/) | Шина событий ESP-IDF (`UMNI_EVENT_*`) |
| [`um_capabilities`](/docs/umni-uni/modules/um-capabilities/) | Реестр включённых возможностей устройства |
| [`um_nvs`](/docs/umni-uni/modules/um-nvs/), [`um_storage`](/docs/umni-uni/modules/um-storage/), [`um_store`](/docs/umni-uni/modules/um-store/) | NVS, SPIFFS (`/spiffs`), JSON-хранилище |
| [`um_log`](/docs/umni-uni/modules/um-log/) | Журнал: RAM-кольцо, опциональный syslog, REST `/api/log` |
| `um_network`, [`um_wifi`](/docs/umni-uni/modules/um-wifi/), [`um_ethernet`](/docs/umni-uni/modules/um-ethernet/) | Сеть: Wi-Fi и W5500 по SPI |
| [`um_sockets`](/docs/umni-uni/modules/um-sockets/), [`um_webserver`](/docs/umni-uni/modules/um-webserver/) | TCP-сокеты, syslog, REST API и OTA |
| [`um_webhooks`](/docs/umni-uni/modules/um-webhooks/), [`um_trust`](/docs/umni-uni/modules/um-trust/) | Вебхуки и доверенное управление по HMAC |
| [`um_dio`](/docs/umni-uni/modules/um-dio/), [`um_opencollectors`](/docs/umni-uni/modules/um-opencollectors/), [`um_buzzer`](/docs/umni-uni/modules/um-buzzer/), [`um_alarm`](/docs/umni-uni/modules/um-alarm/) | Входы/выходы PCF8574, OC, зуммер, тревога |
| `um_adc_common`, [`um_adc`](/docs/umni-uni/modules/um-adc/), [`um_ntc`](/docs/umni-uni/modules/um-ntc/) | Аналоговые входы и NTC |
| [`um_onewire`](/docs/umni-uni/modules/um-onewire/), [`um_opentherm`](/docs/umni-uni/modules/um-opentherm/), [`um_rf433`](/docs/umni-uni/modules/um-rf433/) | 1-Wire, OpenTherm, RF433 |
| [`um_automations`](/docs/umni-uni/modules/um-automations/) | Автоматизации |
| [`um_consts`](/docs/umni-uni/modules/um-consts/) | Именованные константы для правил и cron |
| [`um_cron`](/docs/umni-uni/modules/um-cron/), `um_helpers` | Расписание после NTP, SNTP, mDNS, время |
| [`um_peer_events`](/docs/umni-uni/modules/um-peer-events/) | Подписанные UDP-события датчиков между peer-ами |

## Порядок инициализации {#init-order}

`app_main()` в `main/main.c`:

1. `um_webserver_mark_ota()`
2. `um_capabilities_init()` → `um_events_init()` → `um_nvs_init()` →
   `um_storage_init("/spiffs", NULL, 5, true)`
3. `um_trust_init()` при включённом `TRUST`
4. `um_automations_init()`
5. Подписка на события `UMNI_EVENT_*`
6. Очередь датчиков и задача `sensor_pub`
7. `um_dio_init()` при INPUTS/OUTPUTS → `um_network_init()`
8. ADC: `um_adc_common_init()`, затем `um_ntc_*`, `um_adc_*`
9. Периферия: `um_opencollectors_init()`, `um_buzzer_init()`,
   `um_alarm_init()`, `um_rf_433_init()`, `um_onewire_*`
10. Задача `um_main_device_handler`, затем `um_ot_init()` при OPENTHERM

Порядок важен: сеть и веб-сервер должны иметь доступ к NVS/SPIFFS, а периферия —
к шине событий.

## Схема взаимодействия {#diagram}

![Схема взаимодействия компонентов UMNI Uni](/img/umni-uni/architecture/diagram-events.svg)

## Взаимодействие {#interaction}

- Компоненты общаются через шину событий `um_events` (`UMNI_EVENT_BASE`), а
набор возможностей устройства — `um_capabilities`. Для каждого нового
компонента/фичи (например, `um_access`: `access`, `wiegand`, `dallas`) обновляйте
`base_config.h`, `um_capabilities`, `main.c`, `um_webserver`, `um_trust`,
`um_automations` и документацию.
- Набор возможностей — `um_capabilities` (битовая маска и имена).
- Конфиги — JSON в `/spiffs` (`um_storage`/`um_store`) плюс NVS (`um_nvs`).
- REST API и OTA — `um_webserver`; авторизация — `um_trust`
  (Bearer-токен / Admin-HMAC / peer-HMAC).
- Сетевые события: `UMNI_EVENT_ETH_*`, `UMNI_EVENT_WIFI_*`.

## Соглашения {#conventions}

- Новый компонент: `components/um_<name>/` с `CMakeLists.txt`, `idf_component.yml`,
  `include/um_<name>.h`, `um_<name>.c` и README на русском.
- Условная компиляция — `#include "base_config.h"` и
  `#if UM_FEATURE_ENABLED(NAME)`.
- Логи: `static const char *TAG = "...";` и `ESP_LOGI/W/E`.
- Ошибки: возвращайте `esp_err_t`, не глотайте `ESP_FAIL`.
- Не меняйте публичные имена, сигнатуры, NVS-ключи и JSON-поля без необходимости:
  это ломает совместимость с развёрнутыми устройствами и веб-интерфейсом.
- Новые REST-эндпоинты регистрируйте через
  `um_webserver_register_get/post/put/delete` и не ослабляйте проверки
  `um_trust_enforce`.
- Не логируйте токены, пароли и HMAC-ключи.

::: warning Все компоненты собираются всегда

Фильтрация компонентов по `UM_FEATURE_*` в `CMakeLists.txt` не работает:
`COMPONENTS_BASE_DIR` не задан, а признаки фич ещё не загружены. Отключение
фич действует только через `#if` в C-коде. Учитывайте это, если добавляете
код без guard-ов.

:::

---
title: Конфигурация
sidebar_label: Конфигурация
sidebar_position: 6
description: "Как устроены sdkconfig.defaults, UMNI_DEVICE, Kconfig и разметка flash в UMNI Uni."
---

## Порядок defaults {#defaults-order}

Итоговый `sdkconfig` собирается из нескольких файлов. Поздние переопределяют
ранние:

```text
sdkconfig.defaults
  → sdkconfig.defaults.esp32
  → configs/sdkconfig.defaults.<устройство>
  → configs/sdkconfig.prod        (только при UMNI_PROD=1)
  = sdkconfig                      (генерируется, в git не хранится)
```

`configs/sdkconfig.prod` — только production-настройки: размер, урезанные
mbedTLS/lwIP/Wi-Fi. Состав функций остаётся в профиле устройства; не добавляйте
туда `CONFIG_UM_FEATURE_*`.

## Память сети {#network-memory}

В `sdkconfig.defaults.esp32` заданы консервативные значения под 320 КБ DRAM
(ESP32 classic), чтобы оставить запас для веб-UI, интеграции и TLS:

| Параметр | Значение | Зачем |
| --- | ---: | --- |
| `CONFIG_LWIP_TCPIP_RECVMBOX_SIZE` | 24 | глобальная очередь драйвер → TCP/IP (вместо 32) |
| `CONFIG_LWIP_TCP_WND_DEFAULT` | 4096 | меньше pbuf в полёте на соединение |
| `CONFIG_LWIP_TCP_SND_BUF_DEFAULT` | 4096 | то же для отправки |
| `CONFIG_ESP_WIFI_STATIC_RX_BUFFER_NUM` | 8 | ≥ `RX_BA_WIN` 6; −3,2 КБ постоянно |
| `CONFIG_ESP_WIFI_DYNAMIC_RX_BUFFER_NUM` | 16 | ограничение пика под burst |
| `CONFIG_ESP_WIFI_DYNAMIC_TX_BUFFER_NUM` | 16 | ограничение пика TX |

Число сокетов (`CONFIG_LWIP_MAX_SOCKETS`, `httpd.max_open_sockets`) намеренно
не уменьшается: это ломает одновременную работу веб-UI и интеграции с умным
сервером, а память даёт не количество сокетов, а глубина очередей.

AP-портал: в режиме конфигурации `max_connections=1`, в штатном AP — 2.
Это уменьшает per-station/BA-буферы WiFi-драйвера.

Модули `um_automations`, `um_cron`, `um_dashboard` и `um_consts` не держат
вторую копию состояния в BSS: при сохранении конфига временная копия
выделяется в heap и освобождается после записи. Это освобождает ~21 КБ DRAM.

Wi-Fi можно полностью исключить из сборки: `CONFIG_UM_FEATURE_WIFI=n`.
Это освобождает ~21 КБ DRAM и ~370 КБ flash; `um_network` при этом
принудительно переключает устройство на Ethernet, даже если в NVS был
сохранён WiFi-режим.

## UMNI_DEVICE и функции {#device-vs-features}

`UMNI_DEVICE` — CMake-cache переменная, не Kconfig-символ. Она:

- выбирает файл `configs/sdkconfig.defaults.<устройство>`;
- добавляет в C-код макрос `UMNI_DEVICE="..."`.

Сама по себе она ничего не включает. Состав функций задают
`CONFIG_UM_FEATURE_*`, а пины и параметры — `CONFIG_UM_CFG_*`.

## Смена профиля {#change-profile}

Правильный способ:

```bash
idf.py -D UMNI_DEVICE=umni-c1-mini set-target esp32
idf.py build
```

`set-target` удаляет старый `sdkconfig` (переименовывает в `sdkconfig.old`) и
очищает `build/`. Без этого defaults не применятся.

## menuconfig {#menuconfig}

```bash
idf.py menuconfig
```

Раздел **UMNI Configuration** содержит все `UM_FEATURE_*` и `UM_CFG_*`.
Изменения попадают в локальный `sdkconfig`. Чтобы они сохранились для команды:

1. перенесите нужные строки в `configs/sdkconfig.defaults.<устройство>` или в
   общий `sdkconfig.defaults`;
2. пересоздайте `sdkconfig` через `set-target`.

## Как добавить функцию или параметр {#add-option}

Новые опции добавляются в `main/Kconfig.projbuild`:

```ini
config UM_FEATURE_MY
    bool "My feature"
    default n

config UM_CFG_MY_GPIO
    int "My GPIO"
    range 0 39
    default 21
```

В профиле включайте функцию явно:

```ini
CONFIG_UM_FEATURE_MY=y
CONFIG_UM_CFG_MY_GPIO=21
```

Не добавляйте `CONFIG_UM_FEATURE_*=y` в общий `sdkconfig.defaults`: там всё
выключено, включение должно быть в профиле.

::: info ADC-каналы

`CONFIG_UM_CFG_AI*_ADC_CHANNEL` и `NTC*_ADC_CHANNEL` — вычисляемые значения от
`choice`. Меняйте choice-символ, например
`CONFIG_UM_CFG_AI1_ADC_CHANNEL_7=y`, а не `..._ADC_CHANNEL=7`.

:::

## Версия прошивки {#version}

Версия задаётся в `sdkconfig.defaults`:

```ini
CONFIG_UMNI_FW_VERSION="1.0.3"
```

После правки нужен новый `sdkconfig` (`set-target`) или ручная правка текущего
`sdkconfig`.

## Разметка flash {#flash-layout}

Сейчас используется `partitions.csv`, 4 МБ:

| Offset | Раздел | Размер | Назначение |
| --- | --- | --- | --- |
| `0x9000` | `nvs` | 24 КБ | Wi-Fi, токены, настройки |
| `0xF000` | `phy_init` | 4 КБ | Калибровка RF |
| `0x10000` | `otadata` | 8 КБ | Выбор OTA-слота |
| `0x12000` | `storage` (SPIFFS) | 184 КБ | JSON-конфиги в `/spiffs` |
| `0x40000` | `ota_0` | 1,875 МБ | Прошивка №1 |
| `0x220000` | `ota_1` | 1,875 МБ | Прошивка №2 |

Coredump сейчас **выключен**, раздела `coredump` в действующей таблице нет.
`partitions-coredump.csv` — альтернативная таблица с coredump 64 КБ и OTA-слотами
по 1,5 МБ. Она подключается отдельно через
`CONFIG_PARTITION_TABLE_CUSTOM_FILENAME`.

Профиль `umni-skud` использует `partitions-skud.csv` (4 МБ):

| Offset | Раздел | Размер | Назначение |
| --- | --- | --- | --- |
| `0x9000` | `nvs` | 24 КБ | Настройки, `acc_ack`, `acc_en`, `acc_url` |
| `0xF000` | `phy_init` | 4 КБ | Калибровка RF |
| `0x10000` | `otadata` | 8 КБ | Выбор OTA-слота |
| `0x12000` | `storage` (SPIFFS) | 184 КБ | Конфиги `/spiffs` |
| `0x40000` | `ota_0` | 1,5 МБ | Прошивка №1 |
| `0x1C0000` | `ota_1` | 1,5 МБ | Прошивка №2 |
| `0x340000` | `keys` (SPIFFS) | 256 КБ | Банки ключей `/keys` |
| `0x380000` | `events` (SPIFFS) | 256 КБ | Журнал событий `/events` |

Первая прошивка профиля требует `erase-flash` (новая разметка).

Любое изменение разметки требует `erase-flash` и проверки, что образ влезает в
OTA-слот.

## Защита от частых переключений {#switch-guard}

В `configs/um_switch_guard.h` заданы минимальные паузы между переключениями:

| Опция | По умолчанию | Где действует |
| --- | --- | --- |
| `CONFIG_UM_CFG_SWITCH_MIN_GAP_MS` | 100 мс | Выходы PCF8574 и открытые коллекторы |
| `CONFIG_UM_CFG_OT_MIN_GAP_MS` | 1000 мс | `ch_en` / `dhw_en` OpenTherm |
| `CONFIG_UM_CFG_INPUT_DEBOUNCE_MS` | 30 мс | Входы PCF8574 |
| `CONFIG_UM_CFG_ALARM_DEBOUNCE_MS` | 50 мс | Вход тревоги |

`0` отключает соответствующий лимит.

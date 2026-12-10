---
title: Конфигурация
sidebar_label: Конфигурация
sidebar_position: 6
description: "Как устроены sdkconfig.defaults, UMNI_DEVICE, Kconfig и разметка flash в UMNI Uni."
---

## Порядок defaults {/* #defaults-order */}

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

## UMNI_DEVICE и функции {/* #device-vs-features */}

`UMNI_DEVICE` — CMake-cache переменная, не Kconfig-символ. Она:

- выбирает файл `configs/sdkconfig.defaults.<устройство>`;
- добавляет в C-код макрос `UMNI_DEVICE="..."`.

Сама по себе она ничего не включает. Состав функций задают
`CONFIG_UM_FEATURE_*`, а пины и параметры — `CONFIG_UM_CFG_*`.

## Смена профиля {/* #change-profile */}

Правильный способ:

```bash
idf.py -D UMNI_DEVICE=umni-c1-mini set-target esp32
idf.py build
```

`set-target` удаляет старый `sdkconfig` (переименовывает в `sdkconfig.old`) и
очищает `build/`. Без этого defaults не применятся.

## menuconfig {/* #menuconfig */}

```bash
idf.py menuconfig
```

Раздел **UMNI Configuration** содержит все `UM_FEATURE_*` и `UM_CFG_*`.
Изменения попадают в локальный `sdkconfig`. Чтобы они сохранились для команды:

1. перенесите нужные строки в `configs/sdkconfig.defaults.<устройство>` или в
   общий `sdkconfig.defaults`;
2. пересоздайте `sdkconfig` через `set-target`.

## Как добавить функцию или параметр {/* #add-option */}

Новые опции добавляются в `main/Kconfig.projbuild`:

```kconfig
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

:::note[ADC-каналы]

`CONFIG_UM_CFG_AI*_ADC_CHANNEL` и `NTC*_ADC_CHANNEL` — вычисляемые значения от
`choice`. Меняйте choice-символ, например
`CONFIG_UM_CFG_AI1_ADC_CHANNEL_7=y`, а не `..._ADC_CHANNEL=7`.

:::

## Версия прошивки {/* #version */}

Версия задаётся в `sdkconfig.defaults`:

```ini
CONFIG_UMNI_FW_VERSION="1.0.3"
```

После правки нужен новый `sdkconfig` (`set-target`) или ручная правка текущего
`sdkconfig`.

## Разметка flash {/* #flash-layout */}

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

Любое изменение разметки требует `erase-flash` и проверки, что образ влезает в
OTA-слот.

## Защита от частых переключений {/* #switch-guard */}

В `configs/um_switch_guard.h` заданы минимальные паузы между переключениями:

| Опция | По умолчанию | Где действует |
| --- | --- | --- |
| `CONFIG_UM_CFG_SWITCH_MIN_GAP_MS` | 100 мс | Выходы PCF8574 и открытые коллекторы |
| `CONFIG_UM_CFG_OT_MIN_GAP_MS` | 1000 мс | `ch_en` / `dhw_en` OpenTherm |
| `CONFIG_UM_CFG_INPUT_DEBOUNCE_MS` | 30 мс | Входы PCF8574 |
| `CONFIG_UM_CFG_ALARM_DEBOUNCE_MS` | 50 мс | Вход тревоги |

`0` отключает соответствующий лимит.

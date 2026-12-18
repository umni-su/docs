---
title: Профили устройств
sidebar_label: Профили
sidebar_position: 5
description: "Профили UMNI Uni, матрица функций, распиновка и честные статусы сборки."
---

Профиль устройства — это файл `configs/sdkconfig.defaults.<устройство>`. Он
включает нужные `CONFIG_UM_FEATURE_*` и задаёт пины через `CONFIG_UM_CFG_*`.

## Статусы профилей {#status}

Проверено 07.12.2026 на ESP-IDF 6.1.1:

| Профиль | Состояние | Размер production | Комментарий |
| --- | --- | --- | --- |
| `umni-c1` | Собирается | ~1,09 МБ | Полная конфигурация |
| `umni-c1-mini` | Собирается | ~1,08 МБ | Урезанная C1 |
| `umni-c1-v2` | Собирается | ~1,08 МБ | Ревизия C1 |
| `umni-ot` | Не собирается | — | Пустой профиль, ошибка в `um_dio` |
| `umni-skud` | Собирается | dev ~1,20 МБ | Контроллер СКУД: Wiegand/Dallas, `keys`/`events` по 256 КБ, OTA 1,5 МБ; без OT/RF433/ADC |

OTA-слот в текущей `partitions.csv` — **1,875 МБ**. Production-образы занимают
около 1,08–1,09 МБ, то есть запас есть, но его нужно проверять после добавления
зависимостей. Профиль `umni-skud` использует `partitions-skud.csv` с OTA-слотом
**1,5 МБ** и отдельными SPIFFS-разделами `keys` и `events` по 256 КБ.

::: warning Не обещайте сборку без проверки

Статус профиля меняется. Если вы правите `configs/` или `main/Kconfig.projbuild`,
соберите затронутый профиль и обновите таблицу. Не переносите сюда статусы из
старого README без проверки.

:::

## Матрица функций {#feature-matrix}

`y` — включено, `n` — выключено.

| Функция | `umni-c1` | `umni-c1-mini` | `umni-c1-v2` |
| --- | :---: | :---: | :---: |
| Ethernet + Wi-Fi | y | y | y |
| Веб-сервер, вебхуки, trust | y | y | y |
| OpenTherm | y | y | y |
| 1-Wire | y | y | y |
| RF433 | y | y | y |
| Buzzer | y | y | y |
| NTC1 / NTC2 | y / y | y / y | y / y |
| Аналоговые входы AI1 / AI2 | y / y | n / n | n / n |
| Открытые коллекторы OC1 / OC2 | y / y | n / n | y / n |
| Alarm | y | n | y |
| Дискретные входы | 6 | 2 | 6 |
| Дискретные выходы | 8 | 4 | 8 |
| Автоматизации | y | y | y |
| Cron и журнал | y | y | y |
| Дашборд | y | y | y |
| СКУД (`um_access`: Wiegand/Dallas) | n | n | n |

`umni-ot` — пустой профиль: все функции выключены. Он пока не собирается, потому
что часть компонентов не закрыта guard-ами для отключённых фич.

`umni-skud` — отдельный профиль: `ACCESS`/`WIEGAND`/`DALLAS` включены,
Ethernet+Wi-Fi/webserver/webhooks/trust/log/automations включены; OpenTherm,
RF433, ADC/NTC, 1-Wire-датчики, PCF8574 IO/OC и buzzer выключены. Распиновка:
Wiegand D0/D1 = GPIO 34/35, Dallas = GPIO 32; разделы `keys` и `events` по
256 КБ, OTA-слоты 1,5 МБ (`partitions-skud.csv`).

## Распиновка {#pinout}

Основные отличия профилей:

| Параметр | `umni-c1` | `umni-c1-mini` | `umni-c1-v2` |
| --- | --- | --- | --- |
| I2C SDA / SCL | 23 / 22 | 21 / 22 | 21 / 22 |
| Ethernet SCLK / MOSI / MISO / CS | 18 / 21 / 19 / 5 | 18 / 23 / 19 / 5 | 18 / 23 / 19 / 5 |
| OpenTherm IN / OUT | 26 / 25 | 26 / 25 | 26 / 25 |
| 1-Wire | 17 | 17 | 17 |
| RF433 data | 27 | 27 | 27 |
| Buzzer | 15 | 4 | 4 |
| PCF8574 INT | 16 | 16 | 16 |
| NTC1 / NTC2 (ADC-канал / GPIO) | 0 (36) / 3 (39) | 0 (36) / 3 (39) | 0 (36) / 3 (39) |
| AI1 / AI2 (ADC-канал / GPIO) | 6 (34) / 7 (35) | выкл. | выкл. (пины в профиле остаются) |

Пины выключенных функций могут оставаться в профиле, но не используются. Полный
список — в `configs/sdkconfig.defaults.*` и `main/Kconfig.projbuild`.

## Как выбрать профиль {#choose}

- Нужна полная C1 с аналоговыми входами и двумя OC — `umni-c1`.
- Нужна компактная плата с двумя входами и четырьмя выходами — `umni-c1-mini`.
- Ревизия C1 с другим I2C/SPI и одним OC — `umni-c1-v2`.

Команда сборки:

```bash
idf.py -D UMNI_DEVICE=umni-c1 set-target esp32
idf.py build
```

Подробнее — в разделе [Сборка](/docs/umni-uni/build/).

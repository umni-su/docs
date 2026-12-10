---
title: um_adc
sidebar_label: Аналоговые входы
sidebar_position: 21
slug: /umni-uni/modules/um-adc
description: "Модуль um_adc: два аналоговых входа ADC1, сырые значения, конфигурация и REST."
---

Два аналоговых входа AI1/AI2 на ADC1. Компонент читает сырые значения
(`raw`), хранит последнее измерение и отдаёт его через `/api/state` как
`ai1`/`ai2` (алиасы `adc1`/`adc2`).

Исходники: [`components/um_adc`](https://github.com/umni-su/umni-uni/tree/main/components/um_adc).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_AI=y
CONFIG_UM_FEATURE_AI1=y
CONFIG_UM_FEATURE_AI2=y
CONFIG_UM_CFG_AI1_ADC_CHANNEL=6
CONFIG_UM_CFG_AI2_ADC_CHANNEL=7
```

Допустимые каналы ADC1: `0`, `3`, `6`, `7`. В `umni-c1` используются 6 и 7; в
`umni-c1-mini` и `umni-c1-v2` аналоговые входы выключены.

## Инициализация {/* #init */}

```c
#include "um_adc.h"
#include "um_adc_common.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_adc_common_init());          // общий ADC handle
    adc_oneshot_unit_handle_t handle = um_adc_common_get_handle();

    ESP_ERROR_CHECK(um_adc_init(&handle));          // передать адрес handle
    um_adc_set_all_enabled(true);
}
```

`um_adc_init()` не создаёт собственный ADC-юнит: он использует общий handle из
`um_adc_common`. Если передать `NULL` или неинициализированный handle,
вернётся `ESP_ERR_INVALID_STATE`.

## API {/* #api */}

Заголовок: `include/um_adc.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_adc_init(adc_oneshot_unit_handle_t *handle)` | Настроить каналы |
| `esp_err_t um_adc_read_raw(channel, &raw)` | Прочитать канал |
| `esp_err_t um_adc_get_last_raw(channel, &raw)` | Последнее значение |
| `esp_err_t um_adc_set_channel_enabled(channel, enable)` | Включить/выключить канал |
| `esp_err_t um_adc_set_all_enabled(enable)` | Включить/выключить оба |
| `uint8_t um_adc_read_all_raw(&raw1, &raw2)` | Прочитать все; битовая маска успехов |
| `um_adc_state_t um_adc_get_state(channel)` | Состояние канала |
| `esp_err_t um_adc_deinit(void)` | Освободить ресурсы |

```c
int raw;
if (um_adc_read_raw(UM_ADC_CHANNEL_1, &raw) == ESP_OK) {
    ESP_LOGI("adc", "AI1 raw: %d", raw);
}

int r1, r2;
uint8_t ok = um_adc_read_all_raw(&r1, &r2);
if (ok & 0x01) { /* AI1 ok */ }
if (ok & 0x02) { /* AI2 ok */ }
```

## Конфигурация {/* #config */}

Файл `/spiffs/adc.json` хранит подпись, активность и коэффициенты:

```c
#include "um_adc_config.h"

um_adc_config_load();
const um_adc_channel_config_t *cfg = um_adc_config_get(0);
if (cfg && cfg->active) {
    ESP_LOGI("adc", "AI1: %s", cfg->label);
}
um_adc_config_apply();
```

`scale_factor` и `offset` сохраняются в конфиге, но `um_adc_read_raw()` их не
применяет: наружу отдаётся сырое значение ADC.

## REST {/* #rest */}

- `POST /api/state` с `{"capability":"ai1"}` (или `adc1`) возвращает
  `data.state.value` — сырое число.
- `GET /api/conf?section=ai` / `adc1` — конфигурация канала.
- `POST /api/configuration` — изменение подписи, активности и коэффициентов.

См. [REST API](/docs/umni-uni/rest-api#state).

## Ограничения {/* #limitations */}

- **Только сырые значения.** Пересчёт в вольты и калибровка — на стороне
  потребителя (UI, автоматизация).
- **Оба канала на ADC1.** `ADC_UNIT_1` зашит в коде.
- **Аттенюация 12 dB.** Диапазон входа задан `ADC_ATTEN_DB_12`; изменить его
  через конфиг нельзя.
- **Только четыре канала.** Kconfig предлагает 0, 3, 6, 7.
- **Нет событий от компонента.** Значения публикует задача датчиков в `main.c`
  как `UMNI_EVENT_SENSOR_CHANGED` с capability `ai1`/`ai2`.

---
title: um_ntc
sidebar_label: NTC-термисторы
sidebar_position: 22
slug: /umni-uni/modules/um-ntc
description: "Модуль um_ntc: два NTC-канала, температура, история и статистика, конфигурация."
---

Два канала NTC-термисторов на ADC1. Компонент пересчитывает сопротивление в
температуру по модели B-параметра, хранит последнее значение и историю в
`um_store`, отдаёт её в `/api/state`.

Исходники: [`components/um_ntc`](https://github.com/umni-su/umni-uni/tree/main/components/um_ntc).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_NTC=y
CONFIG_UM_FEATURE_NTC1=y
CONFIG_UM_FEATURE_NTC2=y
CONFIG_UM_CFG_NTC1_ADC_CHANNEL=0
CONFIG_UM_CFG_NTC2_ADC_CHANNEL=3
```

Допустимые каналы ADC1: `0`, `3`, `6`, `7`. В `umni-c1` используются 0 и 3.

## Инициализация {/* #init */}

```c
#include "um_ntc.h"
#include "um_adc_common.h"

void app_main(void)
{
    um_adc_common_init();
    adc_oneshot_unit_handle_t handle = um_adc_common_get_handle();

    ESP_ERROR_CHECK(um_ntc_init(&handle));
    um_ntc_set_all_enabled(true);
    um_ntc_store_init(); // история для графиков
}
```

`um_ntc_init()` использует общий ADC handle. `um_ntc_store_init()` создаёт
хранилища `ntc1`/`ntc2` в `um_store`; без него `um_ntc_get_history_json()`
возвращает ошибку.

## API {/* #api */}

Заголовок: `include/um_ntc.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_ntc_init(adc_oneshot_unit_handle_t *handle)` | Настроить каналы |
| `esp_err_t um_ntc_store_init(void)` | Создать историю в `um_store` |
| `esp_err_t um_ntc_read_temperature(channel, &temp)` | Прочитать температуру, °C |
| `esp_err_t um_ntc_get_last_temperature(channel, &temp)` | Последнее значение |
| `esp_err_t um_ntc_set_channel_enabled(channel, enable)` | Включить/выключить канал |
| `esp_err_t um_ntc_set_all_enabled(enable)` | Включить/выключить оба |
| `uint8_t um_ntc_read_all(&t1, &t2)` | Прочитать все; битовая маска успехов |
| `um_ntc_state_t um_ntc_get_state(channel)` | Состояние канала |
| `char *um_ntc_get_history_json(channel)` | История JSON, освободить `free()` |
| `void um_ntc_get_stats(channel, &min, &max, &avg)` | Статистика по истории |

```c
float t;
if (um_ntc_read_temperature(UM_NTC_CHANNEL_1, &t) == ESP_OK) {
    ESP_LOGI("ntc", "NTC1: %.2f C", t);
}
```

## Параметры расчёта {/* #math */}

В текущей реализации зашиты:

| Параметр | Значение |
| --- | --- |
| `b_value` | 3950 |
| `r25_ohm` | 10 000 Ом |
| `fixed_ohm` | 10 000 Ом |
| Аттенюация | `ADC_ATTEN_DB_12` |
| Схема | NTC на землю |

Если на плате другой номинал или B-коэффициент, показания будут смещены;
изменить параметры через Kconfig нельзя.

## Конфигурация {/* #config */}

Файл `/spiffs/ntc.json`:

```json
{
  "channels": [
    {
      "id": 0,
      "label": "Подача",
      "active": true,
      "offset": 0.0
    }
  ]
}
```

| Поле | Смысл |
| --- | --- |
| `id` | Канал: 0 (NTC1) или 1 (NTC2) |
| `label` | Подпись канала |
| `active` | Включён ли канал |
| `offset` | Калибровочное смещение, °C |

```c
#include "um_ntc_config.h"

um_ntc_config_load();
um_ntc_config_apply();
```

`offset` хранится и отдаётся в конфиге, но `um_ntc_read_temperature()` её
не прибавляет: смещение должен учитывать потребитель.

## REST {/* #rest */}

- `POST /api/state` с `{"capability":"ntc1"}` возвращает
  `data.state.value` и `data.history`.
- `GET /api/conf?section=ntc` — конфигурация каналов.
- `POST /api/configuration` — подпись, активность, калибровка.

См. [REST API](/docs/umni-uni/rest-api#state).

## История {/* #history */}

```json
{
  "name": "ntc1",
  "timestamps": [1795358735579, 1795358795579],
  "values": [27.6, 27.5],
  "count": 2
}
```

История хранится только в ОЗУ (`um_store_save()` — заглушка) и сбрасывается
после перезагрузки. Глубина — 20 последних измерений.

## Ограничения {/* #limitations */}

- **Калибровка не применяется автоматически.** Значение в конфиге —
  справочное; чтобы учесть смещение, добавьте его вручную.
- **Фиксированные параметры термистора.** Другой номинал требует пересборки.
- **История в ОЗУ.** После перезагрузки график пуст.
- **Нет событий от компонента.** Задача датчиков в `main.c` публикует
  `UMNI_EVENT_SENSOR_CHANGED` с capability `ntc1`/`ntc2`.
- **Оба канала на ADC1**, аттенюация 12 dB.

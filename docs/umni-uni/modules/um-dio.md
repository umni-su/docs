---
title: um_dio
sidebar_label: Дискретные входы/выходы
sidebar_position: 17
slug: /umni-uni/modules/um-dio
description: "Модуль um_dio: 6 входов и 8 выходов на PCF8574, прерывания, NVS и REST."
---

Дискретные входы и выходы на двух расширителях PCF8574 по I²C. Выходы
сохраняют состояние в NVS, входы отслеживаются по прерыванию с антидребезгом.
Каналы можно переименовать и отключить через `/spiffs/dio.json`.

Исходники: [`components/um_dio`](https://github.com/umni-su/umni-uni/tree/main/components/um_dio).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_INPUTS=y
CONFIG_UM_FEATURE_OUTPUTS=y
CONFIG_UM_FEATURE_INP1=y
# ... inp2..inp6
CONFIG_UM_FEATURE_OUT1=y
# ... out2..out8
CONFIG_UM_CFG_PCF_INT=16
```

| Параметр | По умолчанию | Назначение |
| --- | --- | --- |
| `CONFIG_UM_CFG_PCF_INT` | `16` | GPIO прерывания входного PCF8574 |
| `CONFIG_UM_CFG_INP1_INDEX`…`INP6_INDEX` | 1…6 | Физический порт входа, 0…7 |
| `CONFIG_UM_CFG_OUT1_INDEX`…`OUT8_INDEX` | 1…7, 0 | Физический порт выхода, 0…7 |
| `CONFIG_UM_CFG_INPUT_DEBOUNCE_MS` | `30` | Антидребезг входов, мс |
| `CONFIG_UM_CFG_SWITCH_MIN_GAP_MS` | `100` | Минимальная пауза между переключениями выхода |

Адреса на шине фиксированы: `0x27` — выходы, `0x26` — входы. Порт `0…7`
соответствует биту PCF8574; `DO_1`…`DO_8` — это сконфигурированные индексы, а не
номера 1…8.

## Инициализация {/* #init */}

```c
#include "um_dio.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_dio_init());

    // Включить выход 1 (индекс задаётся DO_1)
    um_dio_set_output(DO_1, DO_HIGH);
}
```

`um_dio_init()` настраивает I²C, читает маску выходов из NVS (`outputs`),
создаёт задачу мониторинга входов и подписывается на прерывания.

## API {/* #api */}

Заголовок: `include/um_dio.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_dio_init(void)` / `um_dio_deinit(void)` | Запуск и остановка |
| `um_dio_get_input(idx, &state)` | Прочитать вход; `idx` 1…6 |
| `um_dio_get_all_inputs(&mask)` | Все входы битовой маской |
| `um_dio_set_output(idx, level)` | Установить выход; `level` — `DO_HIGH`/`DO_LOW` |
| `um_dio_get_output(idx, &state)` | Прочитать выход |
| `um_dio_toggle_output(idx)` | Инвертировать выход |
| `um_dio_set_all_outputs(mask)` / `um_dio_get_all_outputs(&mask)` | Все выходы |
| `um_dio_off_no_nvs(void)` | Выключить все выходы без записи в NVS |
| `um_dio_get_input_index(n)` | Порт входа по номеру |
| `um_dio_get_config_state(&state)` / `um_dio_get_fn_state(&state)` | Служебные входы кнопки и конфигурации |

```c
bool closed;
if (um_dio_get_input(1, &closed) == ESP_OK && closed) {
    ESP_LOGI("dio", "input 1 active");
}

um_dio_toggle_output(DO_3);
```

## События {/* #events */}

После стабильного изменения входа или выхода публикуется
`UMNI_EVENT_SENSOR_CHANGED` с capability `inpN` / `outN`. Событие использует
`um_event_sensor_payload_t`. Автоматизации и peer-события реагируют на него без
опроса.

## Конфигурация каналов {/* #config */}

Файл `/spiffs/dio.json` создаётся автоматически и содержит человекочитаемые
имена, активность и состояние выхода по умолчанию.

```c
#include "um_dio_config.h"

um_dio_config_load();

const um_dio_config_item_t *in = um_dio_config_get_input(1);
if (in && in->active) {
    ESP_LOGI("dio", "IN1: %s", in->label);
}

um_dio_config_update_output(1, "Насос", true, 0);
um_dio_config_save();
```

Индексы в `um_dio_config_*` — 1-based (1…6 для входов, 1…8 для выходов), в
отличие от `um_dio_set_output()`/`get_output()`, где используется 0-based
индекс порта.

## REST {/* #rest */}

| Метод | URI | Описание |
| --- | --- | --- |
| POST | `/api/switch` | Переключить выход или открытый коллектор |
| POST | `/api/state` | Прочитать `inpN` / `outN` |
| GET | `/api/conf?section=inputs` | Конфигурация входов |
| GET | `/api/conf?section=outputs` | Конфигурация выходов |
| POST | `/api/configuration` | Изменить подписи и активность |

Формат запросов — в [REST API](/docs/umni-uni/rest-api#switch).

## Ограничения {/* #limitations */}

- **Выходы активны низким уровнем.** По умолчанию все биты PCF8574 равны 1
  (нагрузка выключена). В коде логика инвертирована: `DO_HIGH` очищает бит, а
  `DO_LOW` устанавливает.
- **`um_dio_set_all_outputs()` работает с сырой маской**, а не с логическими
  состояниями. Для прикладного кода используйте поштучные вызовы.
- **Guard по времени.** Переключение чаще `SWITCH_MIN_GAP_MS` возвращает
  `ESP_ERR_INVALID_STATE`; автоматизации повторяют попытку на следующем событии.
- **Разная нумерация.** Входы в `um_dio_get_input()` — 1…6, выходы в
  `um_dio_set_output()`/`get_output()` — 0…7; `DO_1`…`DO_8` задают маппинг
  логического канала на порт. Неактивные каналы возвращают
  `ESP_ERR_NOT_SUPPORTED`.
- **Один PCF8574 на входы и один на выходы.** Адреса `0x26`/`0x27` не
  настраиваются.

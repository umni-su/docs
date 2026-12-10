---
title: um_opencollectors
sidebar_label: Открытые коллекторы
sidebar_position: 18
slug: /umni-uni/modules/um-opencollectors
description: "Модуль um_opencollectors: выходы OC1/OC2 на GPIO, NVS, защита от частых переключений."
---

Два выхода с открытым коллектором (OC1/OC2) на GPIO. Используются для
управления реле, насосами и внешними нагрузками. Состояние хранится в NVS и
восстанавливается после перезагрузки.

Исходники: [`components/um_opencollectors`](https://github.com/umni-su/umni-uni/tree/main/components/um_opencollectors).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_OPENCOLLECTORS=y
CONFIG_UM_FEATURE_OC1=y
CONFIG_UM_FEATURE_OC2=y
CONFIG_UM_CFG_OC1_GPIO=14
CONFIG_UM_CFG_OC2_GPIO=12
```

В `umni-c1-mini` оба канала выключены, в `umni-c1-v2` доступен только OC1
(GPIO 31).

## Инициализация {/* #init */}

```c
#include "um_opencollectors.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_opencollectors_init());

    um_opencollectors_set(UM_OC_CHANNEL_1, UM_OC_STATE_ON);
}
```

`um_opencollectors_init()` загружает `/spiffs/opencollectors.json`, читает
состояния из NVS (`ocols`) и применяет их к GPIO.

## API {/* #api */}

Заголовок: `include/um_opencollectors.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_opencollectors_init(void)` | Настроить GPIO и восстановить состояния |
| `um_opencollectors_set(channel, state)` | Включить/выключить канал |
| `um_opencollectors_get(channel, &state)` | Прочитать состояние |
| `um_opencollectors_toggle(channel)` | Инвертировать канал |
| `um_opencollectors_all_off(void)` | Выключить оба канала |
| `um_opencollectors_save_to_nvs(void)` | Сохранить состояния в NVS |

Каналы: `UM_OC_CHANNEL_1`, `UM_OC_CHANNEL_2`. Состояния:
`UM_OC_STATE_OFF` / `UM_OC_STATE_ON`.

```c
um_oc_state_t state;
if (um_opencollectors_get(UM_OC_CHANNEL_1, &state) == ESP_OK) {
    ESP_LOGI("oc", "OC1: %s", state == UM_OC_STATE_ON ? "on" : "off");
}
```

## События {/* #events */}

При изменении публикуется `UMNI_EVENT_SENSOR_CHANGED` с capability `oc1`/`oc2`.
Это позволяет автоматизациям и peer-событиям видеть состояние OC без опроса.

## Конфигурация {/* #config */}

Файл `/spiffs/opencollectors.json`:

```json
{
  "channels": [
    {
      "channel": 0,
      "label": "Relay 1",
      "active": true,
      "state": true
    }
  ],
  "count": 1
}
```

```c
char *json = um_oc_config_get_json(); // освободить free()
um_oc_config_update_channel(0, "Насос", true);
um_oc_config_save();
```

`channel` в конфиге — 0 или 1 (не 1/2). `um_oc_config_update_channel()` с
`label = NULL` меняет только активность.

## REST {/* #rest */}

Переключение — `POST /api/switch` с `{"mode":"opencollectors","index":1,
"level":true}`. Состояние отдаёт `POST /api/state` (`oc1`/`oc2`), конфигурацию —
`GET /api/conf?section=opencollectors`. См.
[REST API](/docs/umni-uni/rest-api#switch).

## Ограничения {/* #limitations */}

- **Guard по времени.** Переключение чаще `CONFIG_UM_CFG_SWITCH_MIN_GAP_MS`
  отклоняется с `ESP_ERR_INVALID_STATE`.
- **Нет ШИМ.** Канал только включается и выключается.
- **Состояние в NVS — одна маска.** `ocols` хранит оба канала в одном байте.
- **Полярность задаётся кодом.** Не подключайте нагрузку, не сверившись с
  конкретной ревизией платы.
- **OC2 отсутствует в `umni-c1-v2`.** Проверяйте `um_capabilities_has(UM_CAP_OC2)`.

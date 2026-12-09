---
title: um_onewire
sidebar_label: 1-Wire
sidebar_position: 23
slug: /umni-uni/modules/um-onewire
description: "Модуль um_onewire: шина DS18B20, поиск датчиков, калибровка, история и REST."
---

Шина 1-Wire для датчиков DS18S20, DS1822, DS18B20 и MAX31850. Компонент
сканирует шину, читает температуры, применяет калибровку и ведёт историю в
`um_store`.

Исходники: [`components/um_onewire`](https://github.com/umni-su/umni-uni/tree/main/components/um_onewire).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_ONEWIRE=y
CONFIG_UM_CFG_ONEWIRE_GPIO=17
```

Максимум датчиков — `ONEWIRE_MAX_SENSORS = 16`.

## Инициализация {/* #init */}

```c
#include "um_onewire.h"
#include "um_onewire_config.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_onewire_init());

    uint8_t count = um_onewire_scan();
    ESP_LOGI("ow", "found %u sensors", count);

    if (um_onewire_config_load() != ESP_OK) {
        um_onewire_config_create_default();
    }
    um_onewire_config_apply();
    um_onewire_config_save();
}
```

`um_onewire_init()` настраивает GPIO и делает первичное сканирование.
`um_onewire_scan()` можно вызывать повторно, но новые датчики на горячую
подхватываются не автоматически.

## API {/* #api */}

Заголовок: `include/um_onewire.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_onewire_init(void)` / `deinit()` | Запуск и остановка шины |
| `uint8_t um_onewire_scan(void)` | Найти датчики |
| `const um_onewire_state_t *um_onewire_get_state(void)` | Состояние шины |
| `uint8_t um_onewire_get_sensor_count(void)` | Количество датчиков |
| `const um_onewire_sensor_t *um_onewire_get_sensor(i)` | Датчик по индексу |
| `esp_err_t um_onewire_read_all_temperatures(void)` | Прочитать все |
| `esp_err_t um_onewire_read_temperature(addr, &temp)` | Прочитать один |
| `esp_err_t um_onewire_set_sensor_active(addr, active)` | Включить/выключить |
| `esp_err_t um_onewire_set_sensor_calibration(addr, offset)` | Задать смещение |
| `esp_err_t um_onewire_get_sensor_calibration(addr, &offset)` | Прочитать смещение |
| `float um_onewire_get_calibrated_temperature(sensor)` | Температура + смещение |
| `void um_onewire_address_to_string(addr, buf)` | Адрес в hex-строку |
| `esp_err_t um_onewire_string_to_address(str, &addr)` | Строка в адрес |
| `const char *um_onewire_sensor_type_to_string(type)` | Имя типа |

```c
const um_onewire_sensor_t *s = um_onewire_get_sensor(0);
if (s) {
    ESP_LOGI("ow", "%s: %.2f C", s->serial, s->temperature);
}
```

## Конфигурация {/* #config */}

Файл `/spiffs/onewire.json`:

```json
{
  "sensors": [
    {
      "sn": "8F00000054683728",
      "label": "Гостиная",
      "location": "1 этаж",
      "active": true,
      "calibration": 0.0
    }
  ]
}
```

| Поле | Смысл |
| --- | --- |
| `sn` | Серийный номер (hex, 16 символов) |
| `label` | Подпись |
| `location` | Расположение |
| `active` | Участвует ли датчик в опросе |
| `calibration` | Смещение, °C (разумный диапазон ±10 °C) |

`um_onewire_config_apply()` применяет конфиг к найденным датчикам и создаёт
записи для новых. `um_onewire_config_save()` записывает файл.

## Калибровка {/* #calibration */}

`um_onewire_read_temperature()` и `read_all_temperatures()` возвращают сырую
температуру. Смещение применяет только
`um_onewire_get_calibrated_temperature(sensor)`:

```c
float t = um_onewire_get_calibrated_temperature(sensor);
```

REST `/api/state` отдаёт `temp` и `calibration` отдельными полями; автоматизации
получают `sensor->temperature` без поправки.

## История и REST {/* #history */}

Каждый датчик пишет измерения в `um_store` под именем своего серийного номера.
`POST /api/state` с `{"capability":"onewire"}` возвращает массив датчиков с
`serial`, `temp`, `value`, `label`, `active`, `calibration` и `history`;
отдельный объект `history` содержит общую историю шины.

```json
{
  "serial": "6000000054760328",
  "temp": 22.9375,
  "value": 22.9375,
  "active": true,
  "calibration": 0.0,
  "history": {
    "name": "6000000054760328",
    "timestamps": [1795358735579],
    "values": [22.9375],
    "count": 1
  }
}
```

История хранится только в ОЗУ. Полный формат — в
[REST API](/docs/umni-uni/rest-api#state).

## Ограничения {/* #limitations */}

- **Сканирование при старте.** Датчик, подключённый после загрузки, появится
  только после повторного `um_onewire_scan()`.
- **Максимум 16 датчиков.** Лишние игнорируются с warning.
- **Калибровка не входит в события.** Автоматизации видят сырое значение.
- **История не переживает перезагрузку.**
- **Один GPIO.** Все датчики на одной шине; адреса уникальны.

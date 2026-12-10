---
title: um_consts
sidebar_label: Константы
sidebar_position: 8
slug: /umni-uni/modules/um-consts
description: "Модуль um_consts: именованные уставки и флаги в consts.json, REST API и события."
---

Именованные константы устройства: уставки, режимы и флаги. Хранятся в
`/spiffs/consts.json`, меняются пользователем через REST или расписанием
`um_cron` и используются в `um_automations` и `um_cron` как значения и пороги.
Константы локальные: в peer-устройства, syslog и вебхуки не транслируются.

Исходники: [`components/um_consts`](https://github.com/umni-su/umni-uni/tree/main/components/um_consts).

## Включение {/* #enable */}

Компонент собирается всегда, отдельного `UM_FEATURE_*` нет. Количество констант
задаёт `CONFIG_UM_CFG_CONSTS_MAX` (по умолчанию 20, диапазон 4…64).

```ini
CONFIG_UM_CFG_CONSTS_MAX=20
```

## Инициализация {/* #init */}

```c
#include "um_consts.h"

void app_main(void)
{
    um_events_init();
    um_nvs_init();
    um_storage_init("/spiffs", NULL, 5, true);
    um_consts_init();          // до um_automations_init()
    um_automations_init();
    // ... выходы и OpenTherm ...
    um_automations_apply_initial();
}
```

Порядок важен: автоматизации разрешают имена констант при загрузке правил.

## Формат файла {/* #file */}

```json
[
  {
    "name": "UM_TEMP_COMFORT",
    "type": "number",
    "value": 22.5,
    "default": 22.0,
    "min": 5,
    "max": 35,
    "step": 0.5,
    "unit": "°C",
    "description": "Комфортная температура"
  },
  {
    "name": "UM_PUMP_STATE",
    "type": "bool",
    "value": false,
    "default": false,
    "description": "Требование работы насоса"
  }
]
```

| Поле | Обязательно | Описание |
| --- | --- | --- |
| `name` | да | `[A-Za-z_][A-Za-z0-9_]*`, до 23 символов, уникально, неизменяемо |
| `type` | нет | `"number"` (по умолчанию) или `"bool"`; после создания не меняется |
| `value` | нет | Текущее значение; для `bool` — `true`/`false` или `0`/`1` |
| `default` | нет | Значение для сброса; по умолчанию равно `value` |
| `min`, `max`, `step` | нет | Только для `number`; используются слайдером в UI |
| `unit` | нет | До 7 символов |
| `description` | нет | До 47 символов |

Значение вне `min`/`max` отклоняется с `ESP_ERR_INVALID_ARG`. Переименование и
смена типа запрещены. Удаление константы, на которую ссылаются автоматизации
или cron, отклоняется.

## API {/* #api */}

Заголовок: `include/um_consts.h`.

| Функция | Описание |
| --- | --- |
| `um_consts_init()` / `um_consts_reload()` / `um_consts_save()` | Загрузка, перечитывание и запись файла |
| `um_consts_exists(name)` | Есть ли константа |
| `um_consts_get(name, &out)` | Скопировать структуру |
| `um_consts_get_value(name, &v)` | Числовое значение (`bool` → 0/1) |
| `um_consts_get_bool(name, &b)` | Только для `bool` |
| `um_consts_set_value(name, v)` / `um_consts_set_bool(name, b)` | Изменить значение и сохранить |
| `um_consts_set_values(items, count)` | Пакетная установка: одна запись файла, события по изменённым |
| `um_consts_reset(name)` | Вернуть `default` |
| `um_consts_count()` / `um_consts_get_by_index(i, &out)` | Перебор |
| `um_consts_get_json()` | JSON-массив, освободить `free()` |
| `um_consts_to_json(&c)` | JSON-объект, освободить `cJSON_Delete()` |
| `um_consts_add(item)` / `um_consts_update(name, item)` / `um_consts_remove(name)` | CRUD из JSON |

## REST API {/* #rest */}

| Метод | URI | Описание |
| --- | --- | --- |
| GET | `/api/consts` | Все константы |
| GET | `/api/consts/{name}` | Одна константа |
| POST | `/api/consts` | Создать |
| PUT | `/api/consts/{name}` | Изменить значение и/или метаданные |
| DELETE | `/api/consts/{name}` | Удалить, если нет ссылок |

```bash
curl -X POST http://<IP>/api/consts \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"name":"UM_TEMP_COMFORT","value":22.5,"default":22,
       "min":5,"max":35,"step":0.5,"unit":"°C"}'

curl -X PUT http://<IP>/api/consts/UM_TEMP_COMFORT \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"value":23.5}'
```

Полные форматы ответов — в
[REST API](/docs/umni-uni/rest-api#consts). Peer-устройства получают `403`:
`/api/consts` закрыт default-deny в `um_trust`.

## Событие {/* #event */}

При изменении, создании, удалении и сбросе публикуется
`UMNI_EVENT_CONST_CHANGED`:

```c
typedef struct {
    char name[32];
    uint8_t type;   // 0 = number, 1 = bool
    bool valid;     // false — константа удалена
    double value;
} um_event_const_payload_t;
```

`um_automations` пересчитывает зависящие от константы правила сразу, не ожидая
следующего события датчика.

## Использование в правилах {/* #rules */}

Вместо числа в условии автоматизации или в действии cron можно указать имя
константы:

```json
{ "capability": "onewire", "subtype": "8F00000054683728",
  "op": "<", "value": "UM_TEMP_COMFORT" }
```

Смена значения через `PUT /api/consts/UM_TEMP_COMFORT` или действием `const`
в cron немедленно пересчитывает правило. Если константа удалена или ещё не
создана, условие считается невалидным (`false`), а действие cron пропускается
с warning в лог.

## Ограничения {/* #limitations */}

- **Не замена NVS.** Константы — пользовательские уставки, а не внутренние
  настройки прошивки.
- **Нет bulk-операций и импорта/экспорта.** Только по одной записи.
- **Запись синхронная.** Каждое изменение перезаписывает весь `consts.json`.
- **Повреждённый файл.** Модуль стартует с пустым списком и пишет warning.
- **Локальность.** Константы не передаются peer-ам и не попадают в syslog/
  webhooks; для удалённого устройства нужна своя константа.

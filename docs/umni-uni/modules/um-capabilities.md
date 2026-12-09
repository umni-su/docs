---
title: um_capabilities
sidebar_label: Возможности
sidebar_position: 4
slug: /umni-uni/modules/um-capabilities
description: "Модуль um_capabilities: реестр включённых возможностей устройства, имена, маски и JSON для UI."
---

Реестр возможностей устройства. На старте компонент собирает список функций,
включённых в прошивке через `CONFIG_UM_FEATURE_*`, и дальше отвечает на вопросы
«есть ли у этого устройства Wi-Fi / NTC1 / out3». На этом списке работают REST
API, `um_trust` и `um_automations`.

Исходники: [`components/um_capabilities`](https://github.com/umni-su/umni-uni/tree/main/components/um_capabilities).

## Включение {/* #enable */}

Отдельного `UM_FEATURE_*` нет. Содержимое реестра определяется другими
опциями: `CONFIG_UM_FEATURE_WIFI`, `CONFIG_UM_FEATURE_NTC1`,
`CONFIG_UM_FEATURE_OUT1` и т. д. Если функция выключена, её имя не попадает ни в
маску, ни в JSON.

## Инициализация {/* #init */}

```c
#include "um_capabilities.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_capabilities_init());
    printf("capabilities: %lu\n",
           (unsigned long)um_capabilities_get_count());
}
```

`um_capabilities_init()` можно вызывать повторно: предыдущий массив
освобождается и строится заново. Делайте это после изменения конфигурации,
если она меняется без перезагрузки.

## Имена возможностей {/* #names */}

| Группа | Имена |
| --- | --- |
| Система | `ethernet`, `wifi`, `webserver`, `webhooks` |
| Протоколы | `opentherm`, `rf433`, `onewire` |
| Безопасность | `alarm` |
| Аналоговые входы | `ai`, `ntc`, `ntc1`, `ntc2`, `ai1`/`adc1`, `ai2`/`adc2` |
| Выходы | `opencollectors`, `oc1`, `oc2`, `buzzer` |
| Дискретные входы | `inputs`, `inp1`…`inp6` |
| Дискретные выходы | `outputs`, `out1`…`out8` |
| Планировщик | `cron` |

`ai1`/`ai2` и `adc1`/`adc2` — два имени одного канала. Первое используется во
внутреннем коде, второе — в правах `um_trust` и REST API. Оба имени попадают в
список, поэтому `um_capabilities_get_count()` считает их раздельно.

## API {/* #api */}

Заголовок: `include/um_capabilities.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_capabilities_init(void)` | Построить реестр по текущему `sdkconfig` |
| `bool um_capabilities_has(um_capability_t cap)` | Проверить возможность по enum |
| `bool um_capabilities_has_by_name(const char *name)` | Проверить по строке |
| `um_capability_t um_capabilities_get_by_name(const char *name)` | Enum по строке или `UM_CAP_NONE` |
| `uint64_t um_capabilities_get_mask(void)` | Битовая маска всех включённых возможностей |
| `uint32_t um_capabilities_get_count(void)` | Количество имён в реестре |
| `const char *um_capabilities_get_name(um_capability_t cap)` | Имя или `NULL` |
| `char *um_capabilities_get_json_array(void)` | JSON-массив имён, освободить `free()` |
| `char *um_capabilities_get_json_object(void)` | JSON-объект `{"wifi":true,...}`, освободить `free()` |
| `bool um_capabilities_has_any(uint64_t mask)` | Есть хотя бы одна возможность из маски |

```c
if (um_capabilities_has(UM_CAP_OPENTHERM)) {
    um_ot_init();
}

if (um_capabilities_has_by_name("ntc1")) {
    // канал NTC1 доступен
}
```

## Маски {/* #masks */}

Публичного макроса `CAP_MASK()` в заголовке нет — он определён только внутри
`um_capabilities.c`. Для групповых проверок используйте сдвиг:

```c
uint64_t sensors = (1ULL << UM_CAP_ADC) | (1ULL << UM_CAP_NTC1) |
                   (1ULL << UM_CAP_NTC2);

if (um_capabilities_has_any(sensors)) {
    // есть хотя бы один аналоговый датчик
}
```

Диапазон `uint64_t` ограничивает реестр 64 возможностями; текущее перечисление
`UM_CAP_COUNT` заметно меньше.

## JSON {/* #json */}

```c
char *array = um_capabilities_get_json_array();
// ["wifi","ethernet","webserver",...]
free(array);

char *object = um_capabilities_get_json_object();
// {"wifi":true,"ethernet":true,...}
free(object);
```

Список возможностей отдаётся в `GET /api/systeminfo`; формат ответа описан в
[REST API](/docs/umni-uni/rest-api#systeminfo).

## Ограничения {/* #limitations */}

- **Реестр статичен во время работы.** Он отражает `CONFIG_UM_FEATURE_*` на
  момент сборки, а не фактическое состояние железа. Если датчик не отвечает,
  возможность всё равно останется в списке.
- **Имена — часть контракта.** По ним выдаются права `um_trust`, строятся
  действия автоматизаций и проверки REST. Не переименовывайте их без миграции.
- **Только включённые функции.** Выключенная возможность не появляется в JSON
  и не может быть выдана peer-у.

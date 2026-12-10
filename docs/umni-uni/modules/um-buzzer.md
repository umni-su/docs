---
title: um_buzzer
sidebar_label: Зуммер
sidebar_position: 19
slug: /umni-uni/modules/um-buzzer
description: "Модуль um_buzzer: простой GPIO-зуммер, одиночные бипы и шаблоны, REST /api/beep."
---

Простой компонент для пьезо-зуммера или бипера на одном GPIO. Умеет включать,
выключать, переключать и проигрывать последовательность бипов — блокирующе или
в отдельной задаче.

Исходники: [`components/um_buzzer`](https://github.com/umni-su/umni-uni/tree/main/components/um_buzzer).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_BUZZER=y
CONFIG_UM_CFG_BUZZER_GPIO=15
```

| Профиль | GPIO |
| --- | --- |
| `umni-c1` | 15 |
| `umni-c1-mini` | 4 |
| `umni-c1-v2` | 4 |

Выход активен высоким уровнем: `UM_BUZZER_ON` выставляет GPIO в 1.

## Инициализация {/* #init */}

```c
#include "um_buzzer.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_buzzer_init());
    um_buzzer_beep(1, 100, 0);
}
```

`um_buzzer_init()` настраивает GPIO и оставляет зуммер выключенным. Повторный
вызов возвращает `ESP_OK` с warning в лог.

## API {/* #api */}

Заголовок: `include/um_buzzer.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_buzzer_init(void)` | Настроить GPIO |
| `esp_err_t um_buzzer_set(um_buzzer_state_t state)` | Включить/выключить |
| `esp_err_t um_buzzer_get(um_buzzer_state_t *state)` | Прочитать состояние |
| `esp_err_t um_buzzer_toggle(void)` | Инвертировать |
| `esp_err_t um_buzzer_beep(beeps, on_ms, off_ms)` | Шаблон, блокирует задачу |
| `esp_err_t um_buzzer_beep_in_task(beeps, on_ms, off_ms)` | Шаблон в отдельной задаче |

```c
um_buzzer_beep(3, 100, 50);  // три коротких
um_buzzer_beep(1, 500, 0);   // один длинный
um_buzzer_beep_in_task(3, 100, 50); // не блокирует вызывающего
```

`off_ms = 0` означает без паузы между бипами (для одного бипа это нормально).
`um_buzzer_beep_in_task()` запускает отдельную задачу; пока шаблон играет,
повторный вызов вернёт `ESP_ERR_INVALID_STATE`.

## REST {/* #rest */}

```http
POST /api/beep
{"count": 3, "on_ms": 60, "off_ms": 60}
```

| Поле | Диапазон | При выходе за диапазон |
| --- | --- | --- |
| `count` | 0…16 | станет `3` |
| `on_ms` | 0…1000 | станет `100` |
| `off_ms` | 0…1000 | станет `100` |

Требует capability `buzzer`; peer-доступ — по праву `buzzer`. См.
[REST API](/docs/umni-uni/rest-api#beep).

## Ограничения {/* #limitations */}

- **Нет мелодий и частоты.** Компонент управляет только уровнем GPIO; тон
  задаёт сама схема зуммера.
- **`um_buzzer_beep()` блокирует задачу** на всё время шаблона.
- **Нет состояния в NVS.** После перезагрузки зуммер всегда выключен.
- **Нет событий.** Компонент не публикует `UMNI_EVENT_*`.

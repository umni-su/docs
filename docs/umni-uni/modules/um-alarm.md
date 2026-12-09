---
title: um_alarm
sidebar_label: Вход тревоги
sidebar_position: 20
slug: /umni-uni/modules/um-alarm
description: "Модуль um_alarm: вход тревоги с прерыванием, антидребезгом, callback и счётчиком."
---

Обработка сигнала тревоги, поданного на клеммы 12 В. Компонент настраивает GPIO
на прерывание, подавляет дребезг, вызывает пользовательский callback и считает
срабатывания.

Исходники: [`components/um_alarm`](https://github.com/umni-su/umni-uni/tree/main/components/um_alarm).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_ALARM=y
CONFIG_UM_CFG_ALARM_GPIO=13
CONFIG_UM_CFG_ALARM_DEBOUNCE_MS=50
```

В `umni-c1` и `umni-c1-v2` вход включён на GPIO 13; в `umni-c1-mini` выключен.

## Инициализация {/* #init */}

```c
#include "um_alarm.h"

static void on_alarm(bool state, void *user_data)
{
    ESP_LOGI("alarm", "state: %s", state ? "HIGH" : "LOW");
}

void app_main(void)
{
    // edge, pull-up, pull-down, debounce_ms
    ESP_ERROR_CHECK(um_alarm_init(UM_ALARM_EDGE_BOTH, false, false, 400));
    ESP_ERROR_CHECK(um_alarm_set_callback(on_alarm, NULL));
}
```

В `main.c` используется `UM_ALARM_EDGE_BOTH` без внутренних подтяжек и с
антидребезгом 400 мс.

## API {/* #api */}

Заголовок: `include/um_alarm.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_alarm_init(edge, pull_up, pull_down, debounce_ms)` | Настроить GPIO и прерывание |
| `esp_err_t um_alarm_set_callback(cb, user_data)` | Назначить обработчик |
| `esp_err_t um_alarm_get_state(bool *state)` | Текущий уровень |
| `esp_err_t um_alarm_get_count(uint32_t *count)` | Счётчик срабатываний |
| `esp_err_t um_alarm_reset_count(void)` | Сбросить счётчик |
| `esp_err_t um_alarm_set_debounce(int ms)` | Изменить антидребезг |
| `esp_err_t um_alarm_deinit(void)` | Снять прерывание и освободить ресурсы |

Режимы фронта: `UM_ALARM_EDGE_FALLING`, `UM_ALARM_EDGE_RISING`,
`UM_ALARM_EDGE_BOTH`.

## Как работает {/* #how */}

1. ISR в IRAM фиксирует фронт и проверяет время с прошлого срабатывания.
2. Событие кладётся в очередь FreeRTOS.
3. Задача обработчика обновляет счётчик и вызывает callback с текущим уровнем.

Callback выполняется в задаче компонента, а не в ISR: в нём можно делать
логирование и вызывать `um_event_publish()`, но не стоит блокировать задачу
надолго.

## Использование в автоматизациях {/* #automations */}

Компонент сам не публикует события. Если нужно управлять выходами по тревоге,
вызовите `um_event_publish()` из callback:

```c
static void on_alarm(bool state, void *arg)
{
    um_event_sensor_payload_t p = {
        .category = "alarm",
        .capability = UM_CAP_ALARM,
        .value = state ? 1 : 0,
        .serial = NULL
    };
    um_event_publish(UMNI_EVENT_SENSOR_CHANGED, &p, sizeof(p), portMAX_DELAY);
}
```

## Ограничения {/* #limitations */}

- **Нет REST-эндпоинта.** Состояние и счётчик доступны только через C API.
- **Нет NVS.** Счётчик живёт до перезагрузки.
- **Один вход.** Несколько зон тревоги требуют нескольких экземпляров или
  внешнего мультиплексора.
- **Антидребезг общий для всех фронтов.** При `EDGE_BOTH` дребезг контакта
  подавляется одним таймером.
- **Callback один.** Повторный `um_alarm_set_callback()` заменяет предыдущий.

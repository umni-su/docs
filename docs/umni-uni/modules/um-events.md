---
title: um_events
sidebar_label: Шина событий
sidebar_position: 3
description: "Модуль um_events: шина событий UMNI_EVENT_*, публикация, подписка и полезная нагрузка."
---

Тонкая обёртка над стандартным циклом событий ESP-IDF. Все компоненты UMNI
публикуют изменения через одну базу `UMNI_EVENT_BASE`, а автоматизации, журнал,
вебхуки и peer-события подписываются на нужные ID.

Исходники: [`components/um_events`](https://github.com/umni-su/umni-uni/tree/main/components/um_events).

## Включение {#enable}

Отдельного `UM_FEATURE_*` нет: компонент собирается всегда и не требует
Kconfig-параметров. `um_events_init()` нужно вызвать до любой публикации или
подписки — обычно сразу после `um_capabilities_init()`.

## Инициализация {#init}

```c
#include "um_events.h"

void app_main(void)
{
    um_capabilities_init();
    ESP_ERROR_CHECK(um_events_init()); // создаёт default event loop
    um_nvs_init();
    // ...
}
```

Повторный вызов безопасен: если цикл уже создан, `ESP_ERR_INVALID_STATE`
превращается в `ESP_OK` с записью в лог.

## События {#events}

| ID | Назначение |
| --- | --- |
| `UMNI_EVENT_ANY` | Псевдо-ID для подписки на все события базы |
| `UMNI_EVENT_ETH_CONNECTED` / `_DISCONNECTED` | Смена состояния Ethernet |
| `UMNI_EVENT_WIFI_CONNECTED` / `_DISCONNECTED` | Подключение и потеря Wi-Fi |
| `UMNI_EVENT_OPENTHERM_CH_ON` / `_OFF` | Команда включения/выключения CH (legacy) |
| `UMNI_EVENT_OPENTHERM_SET_DATA` | Старое обновление данных OpenTherm (не публикуется) |
| `UMNI_EVENT_SENSOR_CHANGED` | Новое значение датчика, входа или выхода |
| `UMNI_EVENT_OUTPUT_CHANGED` | Изменение выхода (зарезервировано) |
| `UMNI_EVENT_INPUT_CHANGED` | Изменение входа (зарезервировано) |
| `UMNI_EVENT_OPENCOLLECTOR_CHANGED` | Изменение OC (зарезервировано) |
| `UM_EVENT_RF433_SCAN` | Результат поиска RF433 (без префикса `UMNI_`) |
| `UMNI_EVENT_PEER_SENSOR_CHANGED` | Значение датчика доверенного устройства |
| `UMNI_EVENT_PEER_UNAVAILABLE` | Peer не отвечает (watchdog автоматизаций) |
| `UMNI_EVENT_CONST_CHANGED` | Изменена локальная константа |

Сейчас DIO, NTC, 1-Wire, OpenTherm и RF433 публикуют изменения через
`UMNI_EVENT_SENSOR_CHANGED` с полями `capability`/`subtype`, а не через
`INPUT_CHANGED`/`OUTPUT_CHANGED`/`OPENCOLLECTOR_CHANGED`. Эти три ID и
`OPENTHERM_SET_DATA` остаются в перечислении для совместимости, но никем не
публикуются.

```c
void on_sensor(void *arg, esp_event_base_t base, int32_t id, void *data)
{
    um_event_sensor_payload_t *p = data;
    // p->category, p->capability, p->value, p->serial
}

um_event_subscribe(UMNI_EVENT_SENSOR_CHANGED, on_sensor, NULL);
```

## Полезная нагрузка {#payload}

| Структура | Поля |
| --- | --- |
| `um_event_sensor_payload_t` | `category`, `capability`, `value`, `serial`, `use_webhooks` |
| `um_event_peer_sensor_payload_t` | `peer_id`, `capability`, `subtype`, `value`, `is_bool`, `age_ms` |
| `um_event_peer_unavailable_payload_t` | `peer_id`, `capability`, `subtype`, `err`, `age_ms` |
| `um_event_const_payload_t` | `name`, `type`, `valid`, `value` |

`category` — строковый указатель на статическую строку компонента-отправителя.
Не освобождайте его и не сохраняйте дольше обработчика.

## API {#api}

Заголовок: `include/um_events.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_events_init(void)` | Создать default event loop (идемпотентно) |
| `esp_err_t um_event_publish(id, data, size, ticks)` | Опубликовать событие в `UMNI_EVENT_BASE` |
| `esp_err_t um_event_subscribe(id, handler, arg)` | Подписать обработчик; `UMNI_EVENT_ANY` — все события |
| `esp_err_t um_event_unsubscribe(id, handler)` | Отписаться |

`um_event_publish()` отклоняет отрицательные ID, кроме `UMNI_EVENT_ANY`.
Тип обработчика — `um_event_handler_t`, совместимый с `esp_event_handler_t`.

## Особенности и ограничения {#limitations}

- **Данные копируются при публикации.** `esp_event_post()` копирует payload в
  очередь, поэтому буфер можно освобождать сразу после вызова. Но обработчик
  получает указатель на копию, а не на исходную структуру.
- **Обработчики выполняются в задаче `sys_evt`.** Не делайте в них блокирующий
  ввод-вывод, `vTaskDelay()` и тяжёлый JSON: это задерживает остальные события.
- **Очередь общая с системными событиями ESP-IDF.** При переполнении
  `esp_event_post()` вернёт ошибку; проверяйте результат в критичных местах.
- **Публикуйте только через `um_event_publish()`.** Прямой `esp_event_post()`
  с другой базой не увидят подписчики UMNI.
- **Событие не гарантирует доставку в webhook.** Решение об отправке принимает
  получатель (см. `use_webhooks` и `um_webhooks_is_enabled()`).
- **Неизменные значения периодических датчиков могут не попадать в
  syslog/webhook.** `publish_sensor_data()` в `main` фильтрует 1-Wire/NTC/AI
  (порог 0.1 °C / 41 отсчёт ADC, heartbeat 5 минут). Сама шина событий не
  фильтруется: `um_automations` и peer-синхронизация получают все события.

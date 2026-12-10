---
title: um_peer_events
sidebar_label: События peer-ов
sidebar_position: 16
slug: /umni-uni/modules/um-peer-events
description: "Модуль um_peer_events: подписанные UDP-события датчиков между доверенными устройствами."
---

Подписанные UDP-события датчиков между доверенными устройствами UMNI. Заменяет
периодический REST-опрос `/api/state` в автоматизациях: изменение датчика
отправляется сразу, без задержки до 10 секунд.

Исходники: [`components/um_peer_events`](https://github.com/umni-su/umni-uni/tree/main/components/um_peer_events).

## Включение {/* #enable */}

Отдельного `UM_FEATURE_*` нет. Компонент работает при наличии `um_trust`:
используются общий секрет пары, права peer-а и nonce ring. Порт —
`UM_PEER_EVENT_PORT = 5140`, отдельный от syslog.

## Сеть {/* #network */}

- Протокол UDP, unicast на сохранённый `last_ip` доверенного устройства из
  `trust.json`.
- mDNS не вызывается: адрес обновляет фоновый механизм `um_trust`.
- Каждое изменение отправляется дважды.
- Раз в 60 с рассылается heartbeat с последними известными значениями.
- Дубликаты отсекаются по nonce ring из `um_trust`.

Вся тяжёлая работа (HMAC, `cJSON`, `sendto`, чтение DIO) выполняется в одной
задаче `peer_pub`. Обработчик `UMNI_EVENT_SENSOR_CHANGED` и callback таймера
только кладут элемент в очередь, поэтому стеки `sys_evt` и `Tmr Svc` не
переполняются.

## Инициализация {/* #init */}

Вызывать **после `um_network_init()`**: `socket()` требует готового TCP/IP стека.
`um_automations_init()` вызывается раньше и уже подписан на
`UMNI_EVENT_PEER_SENSOR_CHANGED`.

```c
um_trust_init();
um_automations_init();
um_network_init();
um_peer_events_init();
```

## Фильтрация прав {/* #filtering */}

Отправитель обходит `um_trust_list()` и отправляет событие только тем peer-ам,
у которых `um_trust_peer_has(peer_id, cap_name)` истинно. Если на `.179` для
`umni-4803a0` выданы права `inp1`, `inp2`, то `.179` получит только эти датчики.

На первом heartbeat кэш заполняется состояниями `inpN`/`outN` через
`um_dio_get_input()` / `um_dio_get_output()` (DIO инициализируется позже
`um_peer_events_init()`). Дальше кэш обновляется из
`UMNI_EVENT_SENSOR_CHANGED`.

## Формат датаграммы {/* #datagram */}

```json
{
  "id": "umni-8aa578",
  "cap": "inp2",
  "sub": "",
  "v": 1,
  "b": true,
  "ts": "1795889235982",
  "n": "<hex nonce>",
  "s": "<hex HMAC-SHA256>"
}
```

Подписывается строка:

```text
<id>\n<cap>\n<sub>\n<%.3f value>
```

HMAC считается общим секретом пары из `/spiffs/trust.json` через
`um_trust_sign()` с `method="UDP"` и `path="/event"`. Проверка —
`um_trust_verify_datagram()`: время в окне `UM_TRUST_TS_WINDOW_MS` (60 с), nonce
не повторялся, HMAC совпал. Повторные и просроченные пакеты молча
отбрасываются, чужие пишут warning в лог.

После успешной проверки приёмник обновляет `last_ip` отправителя и публикует
`UMNI_EVENT_PEER_SENSOR_CHANGED` с `um_event_peer_sensor_payload_t`.

## API {/* #api */}

Заголовок: `include/um_peer_events.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_peer_events_init(void)` | Запустить publisher и listener |
| `UM_PEER_EVENT_PORT` | UDP-порт 5140 |
| `UM_PEER_EVENT_HEARTBEAT_MS` | Период heartbeat 60 000 мс |

## События {/* #events */}

| Событие | Откуда |
| --- | --- |
| `UMNI_EVENT_PEER_SENSOR_CHANGED` | Валидная датаграмма от peer-а |
| `UMNI_EVENT_PEER_UNAVAILABLE` | Нет событий дольше 90 с (watchdog автоматизаций) |

Payload содержит `peer_id`, `capability`, `subtype`, `value`, `is_bool` и
`age_ms`.

## Диагностика {/* #logs */}

```text
I (...) um_peer_events: Peer events initialized on UDP port 5140
W (...) um_peer_events: Rejected UDP event from 192.168.88.179 (umni-8aa578): ESP_ERR_INVALID_RESPONSE
```

`ESP_ERR_INVALID_RESPONSE` — не совпал HMAC; `ESP_ERR_INVALID_STATE` —
просроченный `ts` или повтор nonce.

## Ограничения {/* #limitations */}

- **UDP без гарантий.** Потеря пакета компенсируется повтором и heartbeat, но
  доставка не гарантирована.
- **Нужны права.** Без выданного права на capability событие не отправится.
- **Нужны парные записи.** Отправитель и приёмник должны знать друг друга в
  `um_trust`.
- **Нужно время.** HMAC проверяется в окне 60 с; без NTP события отклоняются.
- **Порт 5140 должен быть открыт** между устройствами; broadcast не
  используется.
- **Только датчики.** Peer-действия (`then`/`else` с `peer`) по-прежнему идут
  через REST.

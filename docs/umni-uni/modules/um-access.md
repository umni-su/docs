---
title: um_access
sidebar_label: СКУД (Wiegand/Dallas)
sidebar_position: 26
description: "Модуль um_access: считыватели Wiegand и Dallas/iButton, банки ключей, оффлайн-журнал событий и доставка на сервер."
---

Компонент СКУД: приём кодов Wiegand и Dallas/iButton, два банка ключей,
проверка «свой/чужой», надёжный журнал событий и HTTP-доставка на сервер с
подтверждением.

Исходники: [`components/um_access`](https://github.com/umni-su/umni-uni/tree/main/components/um_access).

## Включение {#enable}

```ini
CONFIG_UM_FEATURE_ACCESS=y
CONFIG_UM_FEATURE_WIEGAND=y
CONFIG_UM_FEATURE_DALLAS=y
CONFIG_UM_CFG_ACCESS_WIEGAND_D0_GPIO=34
CONFIG_UM_CFG_ACCESS_WIEGAND_D1_GPIO=35
CONFIG_UM_CFG_ACCESS_DALLAS_GPIO=32
CONFIG_UM_CFG_ACCESS_WIEGAND_MAX_KEYS=1024
CONFIG_UM_CFG_ACCESS_DALLAS_MAX_KEYS=1024
```

Пины 34/35 — input-only без внутренней подтяжки; для Wiegand нужна внешняя
подтяжка к 3.3 В и согласование 5 В → 3.3 В. Для Dallas — внешний pull-up
4.7 кОм к 3.3 В, отдельная 1-Wire шина.

## Банки ключей {#keys}

Отдельный SPIFFS-раздел `keys` (256 КБ) монтируется в `/keys`. Формат — один
HEX-код на строку:

```
/keys/wiegand.txt   # 0A1B2C (Wiegand-26, 24 бита данных без чётности)
/keys/dallas.txt    # 0123456789ABCDEF (16 hex ROM)
```

Ёмкость задаётся Kconfig: по умолчанию 1024 слота на банк. В RAM хранятся
компактные записи (Wiegand — 16 Б, Dallas — 8 Б), итого 24 КБ на 1024+1024.
При 1024+1024 файлы занимают ~35 КБ, с учётом `.bak` — ~70 КБ; раздел 256 КБ
держит запас до 2048 слотов на банк (~48 КБ RAM, ~139 КБ флеша с `.bak`).

## События и результат доступа {#events}

На каждое считывание публикуется `UMNI_EVENT_SENSOR_CHANGED`:

- `capability`/`category` — `wiegand` или `dallas`;
- `serial` — HEX-код (Wiegand-26: 6 hex; Dallas: 16 hex ROM);
- `value` — `1` если код есть в банке (`granted`), `0` если неизвестен
  (`unknown`).

Повтор того же кода в пределах 300 мс подавляется. Событие также пишется в
журнал.

## Журнал и доставка {#journal}

Отдельный раздел `events` (256 КБ) монтируется в `/events`. Бинарные сегменты
`ev_XXXXXXXX.log` по 64 КБ (до 3 сегментов, ~6144 события). Запись содержит
`seq`, timestamp, код, источник, результат и CRC32. При переполнении удаляется
самый старый сегмент (счётчик `dropped`). Подтверждённый `ack_seq` хранится в
NVS, полностью подтверждённые сегменты удаляются.

Настройка сервера:

```json
POST /api/settings
{"setting": "access", "values": {"en": true, "url": "http://192.168.1.10:8080/events"}}
```

- окно агрегации после события — 1 с;
- восстановление сети запускает отправку сразу;
- батч до 64 событий, успех — HTTP `2xx`;
- ошибка/таймаут — backoff 5→10→20→40→60 с;
- проверка очереди раз в 30 с; при пустой очереди запросов нет;
- доставка at-least-once: сервер должен дедуплицировать события по `seq`.

Формат батча:

```json
{
  "device": "umni-skud-a1b2c3",
  "timestamp": 1730000000000,
  "count": 1,
  "events": [
    {"seq": 12, "ts": 1730000000000, "source": "wiegand", "serial": "0A1B2C",
     "bits": 24, "result": "granted", "ts_valid": true}
  ]
}
```

Без настроенного сервера журнал работает как локальный лог и читается через
REST.

## API {#api}

Заголовок: `include/um_access.h`.

| Функция | Назначение |
| --- | --- |
| `um_access_init()` / `deinit()` | Запуск/останов |
| `um_access_key_add/remove/clear/contains/count/max/get` | Банки ключей |
| `um_access_keys_json/conf_json/state_json/full_state_json` | JSON-снимки |
| `um_access_events_pending_count/last_seq/ack_seq/dropped/clear/json` | Журнал |
| `um_access_server_enabled/set_*`, `get_server_url`, `validate_url` | Сервер |
| `um_access_scan_set/active/json` | Режим поиска (15 с) |
| `um_access_get_last(source)` | Последнее считывание |

## REST {#rest}

| Метод | URI | Описание |
| --- | --- | --- |
| GET | `/api/conf?section=wiegand` / `dallas` / `access` | Банк или полное состояние |
| POST | `/api/state` `{"capability":"wiegand"\|"dallas"\|"access"}` | Состояние |
| GET | `/api/access/state` | Состояние СКУД |
| GET | `/api/access/events?since=&limit=` | События журнала |
| POST | `/api/access/events/clear` | Очистить журнал |
| POST | `/api/access/scan` `{"enable":true}` | Режим поиска |
| POST | `/api/access/keys` | `add` / `remove` / `clear` |
| POST | `/api/settings` `setting="access"` | Сервер (`en`, `url`) |

Peer-доступ к `/api/access/*` и `setting=access` — по праву `access`.

## Ограничения {#limitations}

- В v1 нет меток у ключей и управления реле/замком/бипером: результат доступа
  доступен в событии и журнале, действие выполняют автоматизации/выходы.
- Wiegand-26 проверяет чётность; другие длины принимаются как raw HEX.
- При 2048 слотах на банк RAM-расход достигает ~48 КБ.

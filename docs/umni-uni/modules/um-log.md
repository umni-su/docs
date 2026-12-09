---
title: um_log
sidebar_label: Журнал событий
sidebar_position: 9
slug: /umni-uni/modules/um-log
description: "Модуль um_log: RAM-кольцо ESP_LOG, REST /api/log и опциональное зеркало в syslog без записи на SPIFFS."
---

Ограниченный журнал событий. Перехватывает вывод ESP-IDF через
`esp_log_set_vprintf()`, складывает последние строки в кольцо в ОЗУ и отдаёт их
через REST. **На SPIFFS журнал не пишется**: история между перезагрузками
сохраняется только внешним syslog-приёмником (опция). UART-лог остаётся прежним.

Исходники: [`components/um_log`](https://github.com/umni-su/umni-uni/tree/main/components/um_log).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_LOG=y
```

| Параметр | По умолчанию | Назначение |
| --- | --- | --- |
| `CONFIG_UM_CFG_LOG_MIN_LEVEL` | `3` (INFO) | Минимальный уровень: 1 ERROR, 2 WARN, 3 INFO |
| `CONFIG_UM_CFG_LOG_LINE_MAX` | `96` | Максимальная длина строки, байт |
| `CONFIG_UM_CFG_LOG_RAM_SLOTS` | `64` | Записей в кольце ОЗУ |
| `CONFIG_UM_CFG_LOG_IGNORE_TAGS` | `um_webserver httpd rest STACK …` | Теги-исключения |
| `CONFIG_UM_CFG_LOG_TAG_LEVELS` | `SPIFFS:1 httpd:1 rest:1 esp_wifi:2 …` | Точечные уровни по тегам; `*` — префикс |
| `CONFIG_UM_CFG_LOG_DEDUP_MS` | `30000` | Окно склейки одинаковых строк |
| `CONFIG_UM_CFG_LOG_SYSLOG` | `n` | Зеркалировать журнал в UDP syslog |
| `CONFIG_UM_CFG_LOG_SYSLOG_MIN_LEVEL` | `2` (WARN) | Минимальный уровень для syslog |
| `CONFIG_UM_CFG_LOG_SYSLOG_FLUSH_MS` | `5000` | Период отправки батча |
| `CONFIG_UM_CFG_LOG_SYSLOG_BATCH` | `8` | Строк в одном syslog-пакете |

Файловых опций (`FILE_LIMIT`, `FLUSH_MS`, `TASK_STACK`) больше нет.

## Как работает {/* #how */}

1. `um_log_init()` подменяет `vprintf` и вызывает оригинал дальше.
2. Строка `ESP_LOGx` проходит фильтры (уровень, ignore-теги, per-tag уровни)
   и попадает в RAM-кольцо; старые записи перезаписываются.
3. `/api/log` отдаёт кольцо с фильтром по уровню и лимитом строк.
4. При включённом `CONFIG_UM_CFG_LOG_SYSLOG` отдельная задача раз в
   `SYSLOG_FLUSH_MS` забирает новые строки не ниже `SYSLOG_MIN_LEVEL` и
   отправляет их батчем через `um_sockets_send_syslog("log", …)`. Транспорт
   использует тот же mDNS-дискавери и HMAC/web-токен, что и остальные события.

Формат строки совпадает с UART:

```text
I (123) boot: Event log ready: 64 slots, syslog=0
E (1240) wifi: STA disconnected
```

Время в скобках — миллисекунды с момента загрузки (uptime), а не Unix-время.

## Инициализация {/* #init */}

```c
um_storage_init("/spiffs", NULL, 8, false); /* для конфигов, не для журнала */
um_log_init();
ESP_LOGI("boot", "Firmware %s, reset=%d",
         CONFIG_UMNI_FW_VERSION, esp_reset_reason());
```

При выключенной `UM_FEATURE_LOG` функция ничего не делает и возвращает `ESP_OK`.

## API {/* #api */}

Заголовок: `include/um_log.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_log_init(void)` | Установить перехватчик и запустить syslog-задачу (если включена) |
| `cJSON *um_log_to_json(limit, min_level)` | Последние записи; освободить `cJSON_Delete()` |
| `esp_err_t um_log_stream_json(limit, min_level, emit, ctx)` | Потоковая отдача для chunked response |
| `esp_err_t um_log_clear(void)` | Очистить RAM-кольцо |
| `void um_log_stats(&total, &dropped, &write_errors)` | Счётчики; `write_errors` всегда 0 |

`limit = 0` или значение больше числа слотов означает «все записи». Уровень
задаётся константами `ESP_LOG_ERROR`, `ESP_LOG_WARN`, `ESP_LOG_INFO`.

## REST {/* #rest */}

```http
GET /api/log?lines=50&level=I
DELETE /api/log
```

Ответ:

```json
{
  "count": 1,
  "total": 137,
  "dropped": 0,
  "write_errors": 0,
  "flushes": 0,
  "lines": [
    {
      "level": "E",
      "ts_ms": 1240,
      "tag": "wifi",
      "msg": "STA disconnected"
    }
  ]
}
```

`level` — `E`, `W` или `I`. `write_errors` и `flushes` оставлены для
совместимости и всегда 0. Эндпоинты защищены обычной авторизацией веб-сервера;
подробности — в [REST API](/docs/umni-uni/rest-api#log).

## Надёжность {/* #reliability */}

- Producer не делает файловый ввод-вывод, `malloc` и не вызывает `ESP_LOGx`:
  только `vsnprintf` в стековый буфер и короткая критическая секция.
- Журнал не участвует в shutdown/restart: писать на диск нечего.
- Syslog-отправка идёт из отдельной задачи; вокруг вызова выставляется флаг,
  чтобы сообщения транспорта не попадали в кольцо (нет рекурсии). При низком
  heap `um_sockets_send_syslog()` сам пропускает пакет.
- Одинаковые подряд идущие строки в окне `DEDUP_MS` сворачиваются в
  `! (repeated N times)`.

## Что не попадает в журнал {/* #not-logged */}

- теги из `CONFIG_UM_CFG_LOG_IGNORE_TAGS` — в первую очередь спам веб-сервера и
  мониторинга стеков;
- уровни ниже `CONFIG_UM_CFG_LOG_MIN_LEVEL` (по умолчанию D/V отсекаются);
- теги/уровни из `CONFIG_UM_CFG_LOG_TAG_LEVELS` (0 — полностью отбросить);
- `ESP_ERROR_CHECK`, `assert()`, panic и TWDT: они пишут через
  `esp_rom_printf` мимо перехватчика. Для диагностики используйте
  `esp_reset_reason()` и coredump.

## Ограничения {/* #limitations */}

- **История теряется при перезагрузке.** На устройстве видны только строки с
  момента старта. Для post-mortem включите syslog-зеркало и держите приёмник.
- **Кольцо ограничено.** 64 строки по 96 байт — это ~6,5 КБ BSS; старые
  записи перезаписываются.
- **Только текстовый лог.** Метаданные (`tag`, `level`, `ts_ms`) разбираются из
  строки, а не хранятся отдельно.
- **UART не отключается.** Перехватчик не подавляет вывод в консоль.

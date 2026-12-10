---
title: um_sockets
sidebar_label: UDP и syslog
sidebar_position: 12
slug: /umni-uni/modules/um-sockets
description: "Модуль um_sockets: UDP syslog, HMAC-подпись, поиск сервера и mDNS-резолв устройств."
---

UDP-транспорт для событий устройства. Отправляет syslog-сообщения на найденный
сервер или broadcast, поддерживает подпись HMAC-SHA256 и резолв доверенных
устройств по mDNS.

Исходники: [`components/um_sockets`](https://github.com/umni-su/umni-uni/tree/main/components/um_sockets).

## Включение {/* #enable */}

Отдельного `UM_FEATURE_*` нет: компонент собирается всегда. Порт syslog хранится
в NVS (`sockp`, по умолчанию `514`) и передаётся в `um_sockets_init()`.

## Инициализация {/* #init */}

```c
uint16_t port = 514;
um_nvs_get_socket_port(&port);

ESP_ERROR_CHECK(um_sockets_init(port));
```

Вызывайте после `um_network_init()` и `um_helpers_mdns_init()`. Инициализация
запускает фоновый поиск серверов через mDNS (`_umni_srv._udp`, до 5 адресов,
повтор раз в 5 минут).

## API {/* #api */}

Заголовок: `include/um_sockets.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_sockets_init(uint16_t port)` | Запустить сокеты и discovery |
| `esp_err_t um_sockets_deinit(void)` | Остановить и закрыть сокеты |
| `esp_err_t um_sockets_reload_discovery(void)` | Принудительно обновить список серверов |
| `esp_err_t um_sockets_send(const char *data)` | Отправить на найденные IP или broadcast |
| `esp_err_t um_sockets_send_syslog(tag, json)` | Отправить syslog-сообщение |
| `void um_sockets_set_syslog_token(const char *token)` | Включить/выключить подпись |
| `esp_err_t um_sockets_resolve(device_id, ip_out, len, &port)` | Найти устройство через `_umni_api._tcp` |

## Формат syslog {/* #syslog */}

Без токена отправляется обычный syslog:

```text
<14>umni-xxxx event: {"timestamp":...,"capability":"...","value":...}
```

Если в NVS задан `httptoken`, тот же токен используется как HMAC-ключ, и
отправляется подписанный конверт:

```json
{
  "alg": "HS256",
  "ctx": "umni.syslog.v1",
  "data": {"timestamp":1795358803854,"capability":"ntc","value":22.9},
  "device": "umni-4803a0",
  "event": "ntc",
  "nonce": "16-byte-random-hex",
  "sig": "hmac-sha256-hex",
  "ts": "1795358803854",
  "v": 1
}
```

Правила подписи:

- алгоритм `HMAC-SHA256`, ключ — веб-серверный токен;
- подписывается канонический JSON без поля `sig`: ключи отсортированы, без
  лишних пробелов;
- `ts` — Unix-миллисекунды строкой, чтобы не терять точность;
- `nonce` — 16 случайных байт в hex;
- `ctx` — фиксированная строка `umni.syslog.v1`.

Приёмник обязан проверить `v/alg/ctx`, окно времени (рекомендуется ±120 с),
повтор nonce и HMAC. Без токена принимается обычный syslog.

## Приёмник для проверки {/* #receiver */}

В компоненте есть `tools/syslog_hmac_receiver.py`:

```bash
python components/um_sockets/tools/syslog_hmac_receiver.py --port 514
python components/um_sockets/tools/syslog_hmac_receiver.py --port 514 \
  --token <WEBSERVER_TOKEN> --host umni-4803a0
```

Без `--token` принимаются незашифрованные события, с `--token` — только
корректные подписанные. Строки начинаются с `OK` или `DROP`.

## mDNS {/* #mdns */}

`um_sockets_resolve()` ищет сервис `_umni_api._tcp` и сверяет `device_id` с
TXT-записями `unique_id`/`id`/`hostname` или именем instance. Это нужно, когда
IP peer-а изменился. Обычные HTTP-вызовы `um_trust` сначала используют кэш
`last_ip` и обращаются к mDNS только при промахе.

## Ограничения {/* #limitations */}

- **UDP без гарантий доставки.** Потеря пакета не приводит к повтору.
- **Broadcast, если сервер не найден.** В сегменте с несколькими получателями
  событие увидят все.
- **Нет шифрования.** Подпись защищает целостность и подлинность, но не
  скрывает содержимое.
- **Токен — общий ключ.** Смена веб-серверного токена ломает проверку на
  приёмнике до обновления конфигурации.
- **Подпись требует синхронного времени.** При отсутствии NTP приёмник с
  настроенным токеном отбросит событие (fail closed).

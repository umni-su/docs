---
title: um_trust
sidebar_label: Доверенные устройства
sidebar_position: 14
slug: /umni-uni/modules/um-trust
description: "Модуль um_trust: сопряжение устройств, HMAC-SHA256, права по capability и REST API."
---

Доверительное управление между контроллерами UMNI. Устройства сопрягаются по
одноразовому коду, обмениваются общим секретом и подписывают взаимные запросы
HMAC-SHA256. Права выдаются отдельно и ограничены именами capability.

Исходники: [`components/um_trust`](https://github.com/umni-su/umni-uni/tree/main/components/um_trust).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_TRUST=y
```

В профиле `umni-c1` функция включена. Инициализация — после `um_nvs_init()` и
`um_storage_init()`:

```c
#if UM_FEATURE_ENABLED(TRUST)
    um_trust_init();
#endif
```

## Модели авторизации {/* #auth */}

| Режим | Как получается | Права |
| --- | --- | --- |
| `UM_AUTH_NONE` | Режим конфигурации или токен не задан | Ограниченный набор |
| `UM_AUTH_LOCAL` | Bearer-токен или Admin-HMAC (`X-UMNI-Device: admin`) | Полный доступ |
| `UM_AUTH_PEER` | HMAC общим секретом peer-а (`X-UMNI-Device: <id>`) | Только выданные capability |

Admin-HMAC использует веб-серверный токен из NVS (`httptoken`) как ключ.
UDP-события `um_peer_events` подписываются тем же секретом пары, но с
canonical string `method="UDP"`, `path="/event"`.

## Схема подписи {/* #signature */}

Каноническая строка, каждое поле с новой строки:

```text
UMNI1
<METHOD>
<PATH>
<TIMESTAMP_MS>
<NONCE_HEX>
SHA256(body)_HEX
```

| Заголовок | Значение |
| --- | --- |
| `X-UMNI-Device` | `device_id` отправителя; для админа — `admin` |
| `X-UMNI-Timestamp` | Unix-время в мс, окно ±60 000 мс |
| `X-UMNI-Nonce` | 16 случайных байт в hex; повтор запрещён |
| `X-UMNI-Signature` | HMAC-SHA256 в hex |
| `X-UMNI-Body-SHA256` | Только для OTA: хэш тела вместо самого тела |

Для подписи нужно синхронизированное время. Без NTP запросы отклоняются.

## Сопряжение {/* #pairing */}

Устройства **A и B добавляют друг друга одновременно**. После сопряжения у
обоих есть запись о второй стороне, но список прав пуст.

1. На A: `POST /api/trust/pair/generate` → `{"pair":"umni-a:<base32>",
   "expires_in":300}`. Код живёт 5 минут, одновременно можно держать до 4 кодов.
2. На B: `POST /api/trust/pair/consume` с кодом и, желательно, `ip`/`port`
   устройства A.
3. B сохраняет A и вызывает `A: POST /api/trust/confirm` с подписью секретом.
4. A подтверждает «висящий» секрет и сохраняет B.

```bash
# A
curl -X POST http://192.168.88.178/api/trust/pair/generate \
  -H "Authorization: Bearer <token-A>"

# B
curl -X POST http://192.168.88.179/api/trust/pair/consume \
  -H "Authorization: Bearer <token-B>" -H "Content-Type: application/json" \
  -d '{"pair":"umni-a:JBSWY3DP...","ip":"192.168.88.178","port":80}'
```

## Права {/* #permissions */}

Право — имя capability. Права выдаёт локальный администратор устройства-
владельца ресурса. Автоматической выдачи при сопряжении нет.

| Право | Что разрешает |
| --- | --- |
| `inp1`…`inp6` | `POST /api/state` и `GET /api/conf?section=inpN` |
| `out1`…`out8` | `POST /api/switch` и `POST /api/state` |
| `ntc1`, `ntc2` | Состояние и конфигурация NTC |
| `adc1`/`ai1`, `adc2`/`ai2` | Аналоговые входы |
| `oc1`, `oc2` | `POST /api/switch` (`mode=opencollectors`) |
| `onewire` | Состояние и конфигурация 1-Wire |
| `rf433` | `POST /api/rf/scan` |
| `buzzer` | `POST /api/beep` |
| `opentherm` | `POST /api/state` и секция `opentherm` в `/api/settings` |
| `inputs`, `outputs`, `ntc`, `ai` | Групповые секции `GET /api/conf` |

```bash
curl -X PUT http://192.168.88.178/api/trust/peer \
  -H "Authorization: Bearer <token-A>" -H "Content-Type: application/json" \
  -d '{"id":"umni-b","name":"Котельная B","permissions":["out1","ntc1","opentherm"]}'
```

Максимум — 8 peer-ов и 24 права на каждого (до 24 символов каждое). Строки
`in`, `out`, `adc`, `oc` больше не принимаются: используйте конкретные каналы.

## REST API {/* #rest */}

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| GET | `/api/trust/pairs` | local | Список пар с правами и IP |
| POST | `/api/trust/pair/generate` | local | Создать код сопряжения |
| POST | `/api/trust/pair/consume` | local | Принять код и выполнить handshake |
| POST | `/api/trust/confirm` | peer | Подтвердить «висящий» секрет |
| PUT | `/api/trust/peer` | local | Изменить имя и/или права |
| DELETE | `/api/trust/peer?id=<id>` | local | Удалить peer |
| POST | `/api/trust/peer/state` | local | Прочитать состояние у peer |
| POST | `/api/trust/peer/switch` | local | Переключить выход/OC у peer |
| POST | `/api/trust/peer/opentherm` | local | Изменить уставки котла у peer |
| POST | `/api/trust/peer/rf/scan` | local | Управлять RF-сканированием у peer |

Все `/api/trust/*`, кроме `confirm`, доступны только локальному админу. Peer
получает `403`.

Прокси-эндпоинты вызывают на целевом устройстве обычные API:

| Действие | Что вызывается у peer | Право |
| --- | --- | --- |
| `peer/state` | `POST /api/state` | Имя capability |
| `peer/switch` (outputs) | `POST /api/switch` | `outN` |
| `peer/switch` (opencollectors) | `POST /api/switch` | `ocN` |
| `peer/opentherm` | `POST /api/settings`, секция `opentherm` | `opentherm` |
| `peer/rf/scan` | `POST /api/rf/scan` | `rf433` |

`index` в `peer/switch` — 1-based.

## API {/* #api */}

Заголовок: `include/um_trust.h`.

| Функция | Описание |
| --- | --- |
| `um_trust_init()` / `um_trust_flush()` | Загрузка и принудительная запись конфига |
| `um_trust_get`, `um_trust_list`, `um_trust_add_or_update`, `um_trust_remove` | Работа с peer-ами |
| `um_trust_set_perms`, `um_trust_peer_has` | Права |
| `um_trust_pair_generate`, `um_trust_pair_consume`, `um_trust_pair_confirm` | Сопряжение |
| `um_trust_sign`, `um_trust_verify_body`, `um_trust_verify_stream` | HMAC |
| `um_trust_verify_datagram` | Проверка UDP-события |
| `um_trust_enforce` | Проверка прав в обработчике |
| `um_trust_call_peer`, `um_trust_call_peer_addr` | Подписанный HTTP к peer |
| `um_trust_peer_execute_action`, `um_trust_peer_read_sensor` | Действия и чтение датчиков |

## Хранение {/* #storage */}

`/spiffs/trust.json`, версия 1:

```json
{
  "version": 1,
  "peers": [
    {
      "id": "umni-b",
      "name": "Котельная B",
      "secret": "<hex 64 символа>",
      "permissions": ["out1", "ntc1"],
      "last_ip": "192.168.1.42",
      "last_port": 80,
      "last_seen_ms": 1719000000000,
      "created_at_ms": 1718900000000
    }
  ]
}
```

`last_seen_ms` живёт только в ОЗУ. Файл пишется при добавлении/удалении peer-а,
смене прав и реальной смене `last_ip`/`last_port`; на каждое UDP-событие запись
не выполняется.

`last_ip` — строка до 45 символов (`UM_TRUST_IP_LEN = 46`): IPv4, IPv4-mapped
(`::ffff:a.b.c.d` приводится к обычному IPv4) или IPv6. При сопряжении адрес
берётся из `getpeername()` запроса `/api/trust/confirm`. ESP-IDF httpd при
`CONFIG_LWIP_IPV6` слушает dual-stack сокет `AF_INET6`, поэтому раньше проверка
только `AF_INET` не срабатывала и `last_ip` оставался пустым (`ip=-` в логе),
пока peer не пришлёт UDP-событие.

## Задержка и mDNS {/* #latency */}

`um_trust_call_peer()` сначала берёт `last_ip` из кэша (TTL 5 минут). mDNS-
запрос `_umni_api._tcp` выполняется только при отсутствии/устаревании кэша или
после ошибки первой попытки, максимум один повтор. Кэш обновляется входящими
UDP-событиями и при резолве через REST.

## Ограничения {/* #limitations */}

- **Удаление одностороннее.** `DELETE /api/trust/peer` убирает запись только на
  этой стороне; для полного разрыва удалите друг друга на обоих устройствах.
- **Нет уведомления об удалении.** Peer узнаёт об этом только по ошибке
  подписи.
- **Нет автоматических прав.** После сопряжения `permissions: []`.
- **Нужен NTP.** Окно ±60 с; при неверном времени запросы отклоняются.
- **mDNS не гарантирован.** В сети без multicast используйте явный `ip` при
  сопряжении; дальше адрес кэшируется.
- **Секреты лежат в SPIFFS открыто.** Защита — только физический доступ.
- **Лимиты фиксированы:** 8 peer-ов, 24 права, 32 байта на ID.

---
title: REST API
sidebar_label: REST API
sidebar_position: 9
description: "Полный справочник REST API UMNI Uni: все эндпоинты um_webserver, авторизация, параметры и ответы."
---

REST API отдаёт компонент `um_webserver`. Все маршруты зарегистрированы в
[`components/um_webserver/um_webserver.c`](https://github.com/umni-su/umni-uni/blob/main/components/um_webserver/um_webserver.c).

::: warning Не публикуйте контроллер в интернет

API рассчитан на локальную сеть или выделенную подсеть. Для внешнего доступа
используйте обратный прокси с HTTPS и ограничением по IP.

:::

## Общие правила {#common}

### Формат ответа {#response-format}

Успех:

```json
{"success": true, "data": {...}}
```

Ошибка:

```json
{"success": false, "error": "Invalid arguments"}
```

Ошибки маппятся из `esp_err_t`:

| Код | Сообщение |
| --- | --- |
| `ESP_ERR_INVALID_ARG` | `Invalid arguments` |
| `ESP_ERR_NOT_FOUND` | `Not found` / `Resource not found` |
| `ESP_ERR_NOT_SUPPORTED` | `Feature disabled` |
| `ESP_ERR_INVALID_STATE` | `Invalid state` |
| `ESP_ERR_TIMEOUT` | `Timeout` |
| `ESP_ERR_NO_MEM` | `Out of memory` |

HTTP-статус чаще всего `200` даже при `success: false`. Исключения — `401`,
`403` и ошибки OTA.

### Авторизация {#auth}

- Все `/api/*` — Bearer-токен:

```http
Authorization: Bearer <token>
```

или query-параметр:

```text
?token=<token>
```

- Если токен в NVS не задан, проверка считается пройденной.
- В **режиме конфигурации** (перемычка установлена) токен тоже обходится.
  Это аварийный режим, не оставляйте его включённым.
- Для доверенных устройств используется HMAC (`X-UMNI-Device`,
  `X-UMNI-Timestamp`, `X-UMNI-Nonce`, `X-UMNI-Signature`). Права проверяет
  `um_trust_enforce`.

### Ограничения тела {#body-limits}

- JSON-запросы `POST`/`PUT`: не более **2048 байт**.
- OTA: не более **5 МБ**, тело — сырой бинарный образ.
- Пустое тело у JSON-эндпоинтов даёт `400 Empty request`.

### Доступ peer-устройств {#peer-access}

| Эндпоинт | Peer-доступ |
| --- | --- |
| `GET /api/systeminfo` | Разрешён |
| `GET /api/conf?section=...` | По праву capability секции |
| `POST /api/state` | По праву запрошенной capability |
| `POST /api/switch` | По праву `outN` / `ocN` |
| `POST /api/settings` | Только секция `opentherm` при праве `opentherm`; секция `access` при праве `access` |
| `POST /api/beep` | По праву `buzzer` |
| `POST /api/rf/scan` | По праву `rf433` |
| `/api/access/*` | По праву `access` |
| `GET /api/configuration`, `/api/reboot`, `/api/ota/*`, `/api/trust/*`, `/api/automations`, `/api/cron`, `/api/consts`, `/api/dashboard*`, `/api/log`, `/api/storage/*`, `/api/wifi/scan`, `/api/webhooks/test` | Запрещён |

## Все эндпоинты {#endpoints}

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/systeminfo` | Системная информация, capabilities, сеть, память |
| `GET` | `/api/diagnostics/tasks` | Остаток стека (watermark) по задачам |
| `GET` | `/api/conf?section=` | Конфигурация секции |
| `GET` | `/api/reboot` | Перезагрузка |
| `POST` | `/api/switch` | Переключить выход или открытый коллектор |
| `POST` | `/api/beep` | Писк бузером |
| `POST` | `/api/opentherm/reset` | Сброс ошибки котла |
| `POST` | `/api/settings` | Сохранить настройки секции |
| `POST` | `/api/webhooks/test` | Отправить тестовый вебхук |
| `POST` | `/api/state` | Текущее состояние capability |
| `GET` | `/api/configuration` | Прочитать конфигурацию устройства |
| `POST` | `/api/configuration` | Сохранить конфигурацию устройства |
| `GET` | `/api/log` | Журнал событий (RAM) |
| `DELETE` | `/api/log` | Очистить журнал |
| `GET` | `/api/storage/list` | Список файлов `/spiffs` |
| `GET` | `/api/storage/file?name=` | Скачать файл конфигурации |
| `PUT` | `/api/storage/file?name=` | Загрузить файл конфигурации |
| `POST` | `/api/storage/format?confirm=FORMAT` | Отформатировать `/spiffs` |
| `GET` | `/api/wifi/scan` | Сканировать Wi-Fi |
| `POST` | `/api/rf/scan` | Запустить RF433-сканирование |
| `GET` | `/api/access/state` | Состояние СКУД, журнала и сервера |
| `GET` | `/api/access/events?since=&limit=` | События журнала СКУД |
| `POST` | `/api/access/scan` | Режим поиска СКУД (`{"enable":true}`) |
| `POST` | `/api/access/keys` | Добавить/удалить/очистить ключи банка |
| `POST` | `/api/access/events/clear` | Очистить журнал событий |
| `GET` | `/api/automations` | Список автоматизаций |
| `POST` | `/api/automations` | Создать автоматизацию |
| `POST` | `/api/automations/{id}/active` | Включить/выключить правило |
| `PUT` | `/api/automations/{id}` | Обновить правило |
| `DELETE` | `/api/automations/{id}` | Удалить правило |
| `GET` | `/api/cron` | Список правил расписания |
| `PUT` | `/api/cron` | Заменить правила расписания |
| `GET` | `/api/consts` | Список именованных констант |
| `POST` | `/api/consts` | Создать константу |
| `GET` | `/api/consts/{name}` | Прочитать константу |
| `PUT` | `/api/consts/{name}` | Обновить значение/метаданные |
| `DELETE` | `/api/consts/{name}` | Удалить константу |
| `GET` | `/api/dashboard` | Layout дашборда |
| `POST` | `/api/dashboard/pages` | Создать страницу дашборда |
| `PUT` | `/api/dashboard/pages/{id}` | Заменить страницу дашборда |
| `DELETE` | `/api/dashboard/pages/{id}` | Удалить страницу дашборда |
| `PUT` | `/api/dashboard/order` | Порядок страниц дашборда |
| `GET` | `/api/dashboard/state` | Значения виджетов дашборда |
| `POST` | `/api/dashboard/set` | Установить значения виджетов |
| `POST` | `/api/dashboard/reset` | Удалить все страницы дашборда |
| `GET` | `/api/trust/pairs` | Список доверенных устройств |
| `POST` | `/api/trust/pair/generate` | Сгенерировать код сопряжения |
| `POST` | `/api/trust/pair/consume` | Принять код сопряжения |
| `POST` | `/api/trust/confirm` | Подтвердить handshake |
| `PUT` | `/api/trust/peer` | Обновить имя и права peer |
| `DELETE` | `/api/trust/peer?id=` | Удалить peer |
| `POST` | `/api/trust/peer/state` | Состояние capability у peer |
| `POST` | `/api/trust/peer/switch` | Переключить выход у peer |
| `POST` | `/api/trust/peer/opentherm` | Уставки котла у peer |
| `POST` | `/api/trust/peer/rf/scan` | RF433-сканирование у peer |
| `POST` | `/api/ota/update` | Обновление прошивки |

`GET /` и `GET /*` отдают тестовую HTML-страницу, если нет SD-карты. Это не
часть REST API.

---

## Система и сеть {#system}

### GET /api/systeminfo {#systeminfo}

Возвращает:

```json
{
  "success": true,
  "data": {
    "hostname": "umni-838a74",
    "title": "Котельная",
    "fw_ver": "1.0.3",
    "device": "umni-c1",
    "uptime": 123456789,
    "reset_reason": 1,
    "time": {
      "unix": 1796891040,
      "utc": "2026-12-10 03:24:00",
      "local": "2026-12-10 06:24:00",
      "tz": "MSK-3",
      "time_synced": true,
      "ntp_synced": true
    },
    "capabilities": ["ethernet", "wifi", "webserver", "opentherm", "ntc1"],
    "automations_enabled": true,
    "cron": {
      "rules": 2,
      "const_refs": 1,
      "ntp_synced": true,
      "last_fire_unix": 1796891040,
      "last_fire": "2026-12-10 06:24:00",
      "last_actions": 2,
      "last_error": null
    },
    "config": true,
    "networks": [
      {
        "name": "ethernet",
        "mac": "44:1d:64:83:8a:77",
        "ip": "192.168.88.122",
        "mask": "255.255.252.0",
        "gw": "192.168.88.9",
        "active": true
      }
    ],
    "heap": {"total": 380928, "free": 190464, "min": 166876},
    "storage": {"mounted": true, "total": 188416, "used": 12345, "free": 176071}
  }
}
```

Поля:

| Поле | Значение |
| --- | --- |
| `hostname` | mDNS-имя устройства |
| `title` | Пользовательское название или `null` |
| `fw_ver` | `CONFIG_UMNI_FW_VERSION` |
| `device` | Профиль сборки (`UMNI_DEVICE`) |
| `uptime` | Время работы, мкс |
| `reset_reason` | `esp_reset_reason()` |
| `time` | Часы устройства: `unix` (сек), `utc`, `local`, `tz` (POSIX-строка из NVS), `time_synced` (часы выставлены), `ntp_synced` (подтверждено SNTP). Если `TZ` в NVS не задан, применяется и сохраняется `MSK-3` |
| `capabilities` | Доступные возможности |
| `automations_enabled` | Автоматизации не отключены |
| `cron` | Состояние планировщика (только при `CONFIG_UM_FEATURE_CRON`): `rules`, `const_refs`, `ntp_synced`, `last_fire_unix`, `last_fire` (локальное время), `last_actions`, `last_error` (`esp_err_to_name()` или `null`) |
| `config` | `true`, если режим конфигурации **не** активен |
| `networks` | Сетевые интерфейсы |
| `heap` | Память |
| `storage` | SPIFFS: `mounted`, а при монтировании — `total/used/free` |

`GET /api/systeminfo` разрешён peer-устройствам без прав.

### `GET /api/diagnostics/tasks` {#diagnostics-tasks}

Возвращает минимальный остаток стека (watermark) по известным задачам. Нужен
для безопасного уменьшения стеков: значение — свободные байты, которые
оставались в задаче за всё время работы. Ориентир — не опускаться ниже
512–1024 байт запаса.

Watermark в простое **не показателен**: пики дают peer-действия (HTTP/cJSON),
OTA и сохранение конфигов. Снимайте значения после нагрузочного сценария,
иначе можно уменьшить стек и получить stack overflow.

```json
{
  "success": true,
  "data": {
    "tasks": [
      {"name": "sensor_pub", "free": 3120},
      {"name": "httpd", "free": 2876}
    ]
  }
}
```

### `GET /api/conf?section=…` {#conf}

Возвращает JSON конфигурации секции. Обязательный query-параметр `section`.

| `section` | Что возвращает | Feature guard |
| --- | --- | --- |
| `onewire` | Массив датчиков 1-Wire | `ONEWIRE` |
| `inputs` | Входы PCF8574 | `INPUTS` |
| `outputs` | Выходы PCF8574 | `INPUTS` (так в коде) |
| `opencollectors` | Открытые коллекторы | `OPENCOLLECTORS` |
| `rf433` | Устройства RF433 + runtime-состояние | `RF433` |
| `adc` или `ai` | Каналы аналоговых входов | `AI1` / `AI2` |
| `ntc` | Каналы NTC | `NTC1` / `NTC2` |

Если секция неизвестна — `Not found`; если функция выключена — `Feature
disabled`; если `section` не передан — `Invalid arguments`.

Пример `inputs`:

```json
{
  "success": true,
  "data": {
    "inputs": [
      {"index": 1, "port": 2, "label": "Вход 1", "active": true, "state": false}
    ],
    "count": 6
  }
}
```

Пример `outputs`:

```json
{
  "success": true,
  "data": {
    "outputs": [
      {"index": 1, "port": 0, "label": "Реле 1", "active": true, "default_state": 0, "state": false}
    ],
    "count": 8
  }
}
```

Пример `opencollectors`:

```json
{
  "success": true,
  "data": {
    "opencollectors": [
      {"index": 0, "label": "OC1", "active": true, "state": false}
    ],
    "count": 2
  }
}
```

Пример `onewire` — массив:

```json
[
  {"serial": "F7062454B2EE5528", "type": 0, "temperature": 22.5, "active": true, "calibration": 0, "label": "Улица"}
]
```

Форма `adc`/`ntc`/`rf433` зависит от компонента; используйте ответ устройства
как источник истины.

::: info Старый `section=dio`

В старых статьях был `GET /api/conf?section=dio`. Текущий код отдаёт `inputs` и
`outputs` отдельно. `dio` вернёт `Not found`.

:::

### GET /api/reboot {#reboot}

Планирует перезагрузку через отдельную задачу. Ответ может прийти с
`success: false` или оборваться — это нормально, устройство уже перезагружается.
Не используйте этот эндпоинт для проверки доступности.

### GET /api/wifi/scan {#wifi-scan}

Сканирует Wi-Fi и возвращает массив:

```json
{
  "success": true,
  "data": [
    {
      "ssid": "HomeWiFi",
      "rssi": -45,
      "channel": 6,
      "authmode": 3,
      "authmode_name": "WPA2-PSK"
    }
  ]
}
```

Требует включённого `WIFI`. Peer-доступ запрещён. В старых статьях указан
`POST /api/wifi/scan`; текущий метод — **GET**.

---

## Конфигурация {#configuration}

### GET /api/configuration {#get-configuration}

Возвращает системные и сетевые настройки:

```json
{
  "success": true,
  "data": {
    "title": "Котельная",
    "username": "admin",
    "password": null,
    "ntp": "pool.ntp.org",
    "timezone": "MSK-3",
    "socket_port": 514,
    "token": "secret_token_12345",
    "network_mode": 1,
    "wifi_sta_ssid": "HomeWiFi",
    "wifi_sta_password": null,
    "wifi_sta_ip_type": 2,
    "wifi_sta_ip": "192.168.1.100",
    "wifi_sta_netmask": "255.255.255.0",
    "wifi_sta_gateway": "192.168.1.1",
    "wifi_sta_dns": "8.8.8.8",
    "wifi_ap_ssid": "umni-838a74",
    "wifi_ap_password": null,
    "eth_ip_type": 1,
    "eth_ip": "192.168.1.200",
    "eth_netmask": "255.255.255.0",
    "eth_gateway": "192.168.1.1",
    "eth_dns": "8.8.8.8",
    "webhook_en": true,
    "webhook_url": "https://example.com/hook"
  }
}
```

Пароли всегда `null`. **Токен возвращается открытым текстом** — считайте ответ
секретом. Поля `webhook_en` и `webhook_url` присутствуют только в профилях с
`CONFIG_UM_FEATURE_WEBHOOKS=y`.

### POST /api/configuration {#post-configuration}

Сохраняет переданные поля. Можно передавать только нужные ключи.

```json
{
  "title": "Котельная",
  "ntp": "pool.ntp.org",
  "timezone": "MSK-3",
  "socket_port": 514,
  "network_mode": 1,
  "eth_ip_type": 2,
  "eth_ip": "192.168.1.200",
  "eth_netmask": "255.255.255.0",
  "eth_gateway": "192.168.1.1",
  "eth_dns": "8.8.8.8"
}
```

| Поле | Значение |
| --- | --- |
| `title` | До 64 байт, без `<`, `>`, `&`, кавычек и управляющих символов |
| `username`, `password` | Меняются только при `"set_credentials": true` |
| `token` | Меняется только при `"set_token": true`; нужен длиннее 10 символов |
| `ntp` | Сервер NTP |
| `timezone` | POSIX TZ, например `MSK-3` |
| `socket_port` | 1…65534, порт syslog |
| `network_mode` | `1` — Ethernet, `2` — Wi-Fi AP, `3` — Wi-Fi STA |
| `wifi_sta_*` | SSID, пароль, тип IP (`1` DHCP, `2` static), адреса |
| `wifi_ap_ssid`, `wifi_ap_password` | Не сохраняются: SSID AP равен hostname, пароль AP — паролю STA |
| `eth_*` | Тип IP (`1` DHCP, `2` static), адреса |

Поля вебхуков (`webhook_en`, `webhook_url`) этим эндпоинтом не сохраняются —
используйте `POST /api/settings` с секцией `webhook`.

Сетевые поля валидируются до записи в NVS:

- любой переданный адрес (`*_ip`, `*_netmask`, `*_gateway`, `*_dns`) должен быть
  корректным IPv4; пустая строка допустима и означает «не менять»;
- при `*_ip_type: 2` должны быть заданы (в запросе или уже в NVS) валидные
  `ip`, `netmask` и `gateway`, иначе ответ — ошибка, конфиг не меняется;
- `wifi_sta_ssid` — не длиннее 32 байт; `wifi_sta_password` — либо пустой
  (открытая сеть), либо 8…63 символа.

Изменения применяются после перезагрузки (`need_reboot: true`). SSID точки
доступа и имя в DHCP-аренде берутся из hostname (`umni-XXXXXX`), а не из
`wifi_ap_ssid`.

::: warning Смена токена

При `"set_token": true` и пустом/коротком `token` сохранённый токен удаляется.
После этого API снова доступен без авторизации, пока не задан новый токен.

:::

Ответ:

```json
{
  "success": true,
  "data": {
    "message": "Configuration saved successfully",
    "need_reboot": true
  }
}
```

`need_reboot` всегда `true` в текущей реализации. Сетевые настройки применяются
после перезагрузки.

---

## Настройки секций {#settings}

### POST /api/settings {#post-settings}

Тело:

```json
{"setting": "<section>", "values": {}}
```

| `setting` | Поля `values` | Feature guard |
| --- | --- | --- |
| `webhook` | `en` (bool), `url` (string) | `WEBHOOKS` |
| `outputs` | `en` (bool), `index` (1…8), `label` (string) | `OUTPUTS` |
| `inputs` | `en` (bool), `index` (1…6), `label` (string) | `INPUTS` |
| `ntc` | `channel`, `active`, `offset`, `label` | `NTC1`/`NTC2` |
| `adc` | `channel`, `active`, `offset`, `label` | `AI1`/`AI2` |
| `opentherm` | `en`, `ch_en`, `ch_sp`, `dhw_en`, `dhw_sp`, `ch2_en`, `cool_en`, `mod`, `otc_en` | `OPENTHERM` |
| `automations` | `en` (bool) | — |
| `rf433` | `serial`, `label`, `alarm`, `type`; `mode: "delete"` для удаления | `RF433` |
| `onewire` | `serial`, `active`, `label`, `calibration` | `ONEWIRE` |
| `access` | `en` (bool), `url` (string) — сервер доставки событий СКУД | `ACCESS` |

Особенности:

- `opentherm` меняет только переданные поля. Полный список полей и ограничений —
  в [документации `um_opentherm`](/docs/umni-uni/modules/um-opentherm/).
- `automations` сохраняет флаг «автоматизации выключены» и возвращает
  `{"reboot_required": true}`.
- `rf433` при `{"mode":"delete","serial":...}` удаляет устройство. В остальных
  случаях нужны `serial`, `label`, `alarm`, `type`.
- `onewire` обновляет существующий датчик по серийному номеру.
- `webhook` принимает только `http://`/`https://`-URL с непустым хостом
  (до 1023 байт); пустая строка удаляет URL. Успех записи в NVS проверяется,
  ошибка возвращается как `success: false`.
- Секции `mqtt` в текущем коде нет, хотя она встречается в старой документации.

Успешный ответ обычно `{"success": true}` или `{"success": true, "data": {...}}`;
конкретные поля зависят от секции.

### POST /api/webhooks/test {#post-webhooks-test}

Синхронно отправляет тестовый payload на сохранённый URL вебхука. Доступен
только администратору и только при `CONFIG_UM_FEATURE_WEBHOOKS=y`.

```json
{}
```

Успех — только при HTTP 2xx от получателя:

```json
{
  "success": true,
  "data": {
    "message": "Test webhook sent successfully"
  }
}
```

При выключенных вебхуках или пустом URL — `success: false` с ошибкой
(`Invalid state`), при неверном URL — `Invalid arguments`, при сетевой ошибке
и 5xx — `Operation failed`, при 4xx от получателя — `Invalid peer response`.

---

## Входы, выходы и датчики {#io}

### POST /api/switch {#switch}

```json
{"mode": "outputs", "index": 1, "level": true}
```

| Поле | Значения |
| --- | --- |
| `mode` | `outputs` или `opencollectors` |
| `index` | Для `outputs` — 1…8; для `opencollectors` — 0…1 |
| `level` | `true` / `false` |

`outputs` внутри вызывает `um_dio_set_output(index - 1, level)`.
`opencollectors` передаёт индекс как есть (`0` — OC1, `1` — OC2).

Если функция выключена, обработчик может вернуть `success: true`, не выполнив
действие. Проверяйте `capabilities` в `/api/systeminfo`.

### POST /api/beep {#beep}

```json
{"count": 3, "on_ms": 60, "off_ms": 60}
```

| Поле | Допустимо | При выходе за диапазон |
| --- | --- | --- |
| `count` | 0…16 | станет `3` |
| `on_ms` | 0…1000 | станет `100` |
| `off_ms` | 0…1000 | станет `100` |

Требует `BUZZER`. Peer-доступ — по праву `buzzer`.

### POST /api/state {#state}

```json
{"capability": "ntc1"}
```

| `capability` | Ответ `data.state` |
| --- | --- |
| `opentherm` | Объект состояния котла, см. [um_opentherm](/docs/umni-uni/modules/um-opentherm/) |
| `ntc1`, `ntc2` | `{"value": 27.6}` |
| `ai1`, `ai2` | `{"value": 1234}` — сырое значение ADC |
| `inp1`…`inp6` | `{"value": true}` |
| `out1`…`out8` | `{"value": false}` |
| `onewire` | Массив датчиков с `serial`, `temp`, `value`, `active`, `calibration`, `history` |
| `wiegand` / `dallas` | Банк ключей и последнее считывание (`keys`, `count`, `max`, `last`, `scan`) |
| `access` | Сервер, журнал (`last_seq`, `ack_seq`, `pending`, `dropped`) и счётчики банков |

История (`data.history`) добавляется, если для capability есть store. Для
OpenTherm история пока не пишется.

Пример `ntc1`:

```json
{
  "success": true,
  "data": {
    "state": {"value": 27.62923812866211},
    "history": {
      "name": "ntc1",
      "timestamps": [1777483230583],
      "values": [27.62923812866211],
      "count": 1
    }
  }
}
```

Peer-доступ — по праву, совпадающему с `capability`.

### POST /api/rf/scan {#rf-scan}

```json
{"mode": true}
```

Запускает поиск RF433-устройств. Результаты доступны через
`GET /api/conf?section=rf433` и события RF433. Требует `RF433`; peer-доступ — по
праву `rf433`.

### POST /api/opentherm/reset {#ot-reset}

Сбрасывает ошибку котла. Только локальный админ; peer-доступ запрещён.

```json
{}
```

Ответ:

```json
{
  "success": true,
  "data": {"reset_sent": true, "pending": false, "reason": "ok"}
}
```

Подробности — в [um_opentherm](/docs/umni-uni/modules/um-opentherm/#rest-reset).

---

## Автоматизации {#automations}

### GET /api/automations {#get-automations}

Возвращает массив правил. Если файла нет — пустой массив.

### POST /api/automations {#post-automations}

Создаёт правило. Текущий формат:

```json
{
  "active": true,
  "if": {
    "type": "any",
    "rules": [
      {"capability": "ntc1", "op": ">", "value": 30.0}
    ]
  },
  "then": [
    {"capability": "out1", "action": 1}
  ],
  "else": [
    {"capability": "out1", "action": 0}
  ]
}
```

- `if.type` — `any` или `all`.
- `if.rules` — непустой массив условий.
- Условие: `capability`, `op`, `value`, опционально `subtype`, `hysteresis`,
  `min`, `max`, `peer`.
- Действие: `capability`, `action` (`0`/`1`), опционально `subtype`, `peer`.
- `active` опционален; сервер сам назначает `id`.

::: warning Старый формат не подходит

В REST API v1.0 было `if: {"capability": ..., "op": ..., "value": ...}`.
Текущий `um_webserver` требует `if.type` и `if.rules`; старый формат вернёт
`Invalid arguments`.

:::

Полная схема — в
[`components/um_automations/README.md`](https://github.com/umni-su/umni-uni/blob/main/components/um_automations/README.md).

### `PUT /api/automations/{id}` {#put-automations}

Обновляет правило по ID. Тело — та же структура, что у `POST`. Если `active` не
передан, сохраняется текущее значение.

### `POST /api/automations/{id}/active` {#active-automations}

```json
{"active": false}
```

Включает или выключает правило без перезаписи файла.

### `DELETE /api/automations/{id}` {#delete-automations}

Удаляет правило по ID.

Peer-доступ ко всем `/api/automations` запрещён.

---

## Расписания {#cron}

### GET /api/cron {#get-cron}

Возвращает массив правил. Если файла нет — пустой массив.

### PUT /api/cron {#put-cron}

Заменяет **весь** массив правил.

```json
[
  {
    "name": "Утро: отопление",
    "active": true,
    "cron": "30 6 * * 1-5",
    "actions": {
      "out1": true,
      "out2": false,
      "oc1": true,
      "const": {"UM_TEMP_COMFORT": 21.5, "UM_NIGHT_MODE": true},
      "opentherm": {"ch": true, "ch_sp": "UM_TEMP_COMFORT", "dhw": false, "dhw_sp": 45}
    }
  }
]
```

- Максимум 16 правил, до 8 действий в каждом.
- `cron` — минуты, часы, день месяца, месяц, день недели.
- Действия: `out1…out8`, `oc1`, `oc2` — `true`/`false`/`"toggle"`;
  `const` — объект «имя константы → значение/флаг»;
  `opentherm.ch`, `opentherm.dhw` — `true`/`false`/`"toggle"`;
  `opentherm.ch_sp`, `opentherm.dhw_sp` — `0…100` или имя константы.
- `const`-действия применяются одним пакетом до остальных действий; изменение
  константы сразу пересчитывает автоматизации.
- Расписание выполняется только после синхронизации NTP.

Peer-доступ запрещён.

---

## Константы {#consts}

Именованные константы (`um_consts`) — числа и флаги, которые пользователь
задаёт через REST или расписание cron, а автоматизации и cron используют в
условиях и действиях. Хранятся в `/spiffs/consts.json`.

### GET /api/consts {#get-consts}

Возвращает массив:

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
  }
]
```

### `GET /api/consts/{name}` {#get-const}

Возвращает одну константу. Неизвестное имя — `Not found`.

### POST /api/consts {#post-consts}

Создаёт константу:

```json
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
}
```

| Поле | Обязательно | Правила |
| --- | --- | --- |
| `name` | Да | `[A-Za-z_][A-Za-z0-9_]*`, до 23 символов, уникально |
| `type` | Нет | `number` (по умолчанию) или `bool`; после создания не меняется |
| `value` | Да | Число; для `bool` — `true`/`false` или `0`/`1` |
| `default` | Нет | По умолчанию равно `value` |
| `min`, `max`, `step` | Нет | Только для `number` |
| `unit` | Нет | До 7 символов |
| `description` | Нет | До 47 символов |

Максимум констант — `CONFIG_UM_CFG_CONSTS_MAX` (по умолчанию 20).

### `PUT /api/consts/{name}` {#put-const}

Меняет `value` и/или метаданные. Тип менять нельзя. Пример:

```json
{"value": 23.5}
```

### `DELETE /api/consts/{name}` {#delete-const}

Удаляет константу. Если она используется в автоматизации или cron, вернётся
`Invalid state`.

Peer-доступ ко всем `/api/consts` запрещён. При изменении публикуется
`UMNI_EVENT_CONST_CHANGED`.

---

## Дашборд {#dashboard}

Пользовательский дашборд (`um_dashboard`) хранит только layout в
`/spiffs/dashboard.json`; значения виджетов резолвятся на лету из констант и
OpenTherm. Полное описание схемы и ограничений — на странице
[`um_dashboard`](/docs/umni-uni/modules/um-dashboard/).

### GET /api/dashboard {#get-dashboard}

```json
{
  "version": 1,
  "pages": [
    {
      "id": 1,
      "title": "Котельная",
      "icon": "thermostat",
      "cards": [
        {"src": "const:CH_SETPOINT", "layout": "half", "widget": "auto", "icon": "water-thermometer"}
      ]
    }
  ]
}
```

`src` — `const:<NAME>`, `ot:<field>` или `ot:panel`; `layout` — `full`,
`two-thirds`, `three-quarters`, `half`, `third`, `quarter`, `half-xs`;
`widget` — `auto`, `slider`, `input`, `switch`, `stat`, `panel`.

### GET /api/dashboard/state {#dashboard-state}

```json
{
  "version": 1,
  "ts": 123456789,
  "items": {
    "const:CH_SETPOINT": {"ok": true, "kind": "number", "value": 55,
                          "min": 35, "max": 75, "step": 0.5, "unit": "°C", "ro": false},
    "const:REMOVED": {"ok": false, "error": "not_found"},
    "ot:boiler_temperature": {"ok": true, "kind": "number", "value": 47.5, "ro": true},
    "ot:panel": {"ok": true, "kind": "group", "ro": false, "fields": {
      "ch_sp": {"value": 55, "min": 20, "max": 80, "step": 1, "ro": false},
      "dhw_sp": {"value": 50, "min": 35, "max": 60, "step": 1, "ro": false},
      "ch_en": {"value": true, "ro": false},
      "dhw_en": {"value": false, "ro": false},
      "boiler_temperature": {"value": 47.5, "unit": "°C", "ro": true},
      "flame_on": {"value": true, "ro": true},
      "dhw_present": {"value": true, "ro": true},
      "is_fault": {"value": false, "ro": true},
      "fault_code": {"value": 0, "ro": true},
      "reset_available": {"value": true, "ro": true},
      "reset_pending": {"value": false, "ro": true}
    }}
  }
}
```

`ro: true` — значение только для чтения. `ot:panel` — одна карточка с
уставками CH/DHW, температурой носителя и переключателями; при ошибке котла
показывает код и кнопку сброса (`POST /api/opentherm/reset`).

Одинаковые `src` на разных страницах дедуплицируются.

### POST /api/dashboard/set {#dashboard-set}

```json
{"items": [
  {"src": "const:CH_SETPOINT", "value": 55},
  {"src": "ot:ch_en", "value": true}
]}
```

До 8 элементов. Ответ — `{"items": {"<src>": {...}}}`: при успехе это полный
элемент состояния (как в `GET /state`), при ошибке — `{"ok": false, "error": ...}`;
ошибки по элементу не отменяют остальные. Диапазоны и типы проверяют
`um_consts` и `um_opentherm`.

### Страницы {#dashboard-pages}

`POST /api/dashboard/pages` создаёт страницу и возвращает её `id`;
`PUT /api/dashboard/pages/{id}` заменяет страницу целиком;
`DELETE /api/dashboard/pages/{id}` удаляет; `PUT /api/dashboard/order` с
`{"ids": [2, 1, 3]}` меняет порядок; `POST /api/dashboard/reset` удаляет все
страницы. Страница сохраняется отдельным запросом из-за лимита тела 2048 байт.

Требует `DASHBOARD`. Peer-доступ ко всем `/api/dashboard*` запрещён.

---

## Журнал {#log}

### GET /api/log?lines=50&level=I {#get-log}

| Параметр | Значение |
| --- | --- |
| `lines` | Сколько строк вернуть, по умолчанию 50 |
| `level` | `E`, `W` или `I` (по умолчанию `I`) |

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

Журнал хранится только в RAM (последние 64 строки). После перезагрузки он
пуст; историю сохраняет только syslog-приёмник (`CONFIG_UM_CFG_LOG_SYSLOG`).
`write_errors` и `flushes` всегда 0 и оставлены для совместимости.

Требует `LOG`. Peer-доступ запрещён.

### DELETE /api/log {#delete-log}

Очищает журнал. Ответ: `{"success": true, "data": {"cleared": true}}`.

---

## Резервное копирование {#backup}

Доступно только локальному администратору (Bearer/`?token=`); peer-HMAC
отклоняется. Подробности — в [`um_backup`](/docs/umni-uni/modules/um-backup/).

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/storage/list?all=0` | Файлы в `/spiffs`; `all=1` показывает `.bak/.new`; `mount=keys\|events` — раздел ключей/журнала |
| `GET` | `/api/storage/file?name=<file>` | Скачать файл (octet-stream, чанками); поддерживает `mount=keys\|events` |
| `PUT` | `/api/storage/file?name=<file>` | Загрузить файл (до 32 КБ); поддерживает `mount=keys\|events` |
| `POST` | `/api/storage/format?confirm=FORMAT` | Отформатировать раздел |

`GET /api/storage/list`:

```json
{
  "success": true,
  "data": {
    "mount": "/spiffs",
    "count": 1,
    "files": [{"name": "consts.json", "size": 412}],
    "upload_max": 32768,
    "total": 165911,
    "used": 2100
  }
}
```

`PUT` пишет через `.tmp → fsync → .new → .bak/основной` и возвращает
`need_reboot: true`: после восстановления конфигов нужна перезагрузка.
Формат требует `confirm=FORMAT` (или заголовок `X-UMNI-Confirm: FORMAT`),
удаляет все файлы раздела и не затрагивает NVS.

Для профиля `umni-skud` параметр `mount=keys` адресует `/keys` (`wiegand.txt`,
`dallas.txt`), `mount=events` — `/events` (сегменты журнала). Формат и загрузка
через backup не меняют RAM-состояние до перезагрузки; после загрузки ключей
требуется reboot. Бинарный журнал событий лучше не редактировать вручную.

---

## Доверенные устройства {#trust}

Все эндпоинты `/api/trust/*`, кроме `confirm`, доступны только локальному
админу. Подробная модель прав и сопряжения — в
[`components/um_trust/docs/API.md`](https://github.com/umni-su/umni-uni/blob/main/components/um_trust/docs/API.md).

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/trust/pairs` | Список peer-устройств |
| `POST` | `/api/trust/pair/generate` | Код сопряжения на 5 минут |
| `POST` | `/api/trust/pair/consume` | Принять код и выполнить mutual confirm |
| `POST` | `/api/trust/confirm` | Подтвердить handshake (только peer) |
| `PUT` | `/api/trust/peer` | Заменить имя и права peer |
| `DELETE` | `/api/trust/peer?id=<id>` | Удалить peer |
| `POST` | `/api/trust/peer/state` | Запросить состояние capability у peer |
| `POST` | `/api/trust/peer/switch` | Переключить выход у peer |
| `POST` | `/api/trust/peer/opentherm` | Передать уставки котла peer |
| `POST` | `/api/trust/peer/rf/scan` | Запустить RF433-скан у peer |

Пример выдачи прав:

```json
{
  "id": "umni-b",
  "name": "Котельная B",
  "permissions": ["out1", "out2", "ntc1", "opentherm"]
}
```

Права заменяются полностью. `PUT` с `"permissions": []` отбирает все права.
Строки `in`, `out`, `adc`, `oc` не являются валидными правами; используйте
`inpN`, `outN`, `aiN`/`adcN`, `ocN`.

### POST /api/trust/peer/state {#peer-state}

```json
{"id": "umni-b", "capability": "ntc1"}
```

Инициатор должен иметь право `ntc1` на целевом устройстве. Ответ пробрасывается
от `/api/state` целевого устройства.

### POST /api/trust/peer/switch {#peer-switch}

```json
{"id": "umni-b", "mode": "outputs", "index": 1, "level": true}
```

Для `mode: "outputs"` нужно право `outN`; для `mode: "opencollectors"` — `ocN`.
Индекс передаётся в `/api/switch` без изменений.

### POST /api/trust/peer/opentherm {#peer-opentherm}

```json
{"id": "umni-b", "ch_en": true, "ch_sp": 60, "dhw_en": false, "dhw_sp": 45}
```

Поле `id` удаляется, остальное уходит на peer как
`POST /api/settings` с `setting: "opentherm"`. Можно передать и
`{"id":"umni-b","values":{...}}`.

### POST /api/trust/peer/rf/scan {#peer-rf-scan}

```json
{"id": "umni-b", "mode": true}
```

Уходит на peer как `POST /api/rf/scan`.

---

## OTA {#ota}

### POST /api/ota/update {#ota-update}

Принимает **сырой бинарный образ** прошивки, не JSON.

```http
POST /api/ota/update
Authorization: Bearer <token>
Content-Type: application/octet-stream

<binary firmware image>
```

- Максимальный размер — 5 МБ.
- Проверяется `project_name`: образ должен быть собран для этого профиля.
- Bearer-токен или Admin-HMAC с хэшем тела.
- Peer-доступ запрещён.
- При успехе устройство перезагрузится через несколько секунд.

Успешный ответ:

```json
{
  "success": true,
  "message": "Update successful. Device will reboot in 5 seconds...",
  "bytes_written": 1145856
}
```

Ошибки:

| HTTP | `error` | Причина |
| --- | --- | --- |
| `400` | `Empty request` | Пустое тело |
| `400` | `Firmware is not for this device` | Другой `project_name` |
| `400` | `Body hash mismatch` | Не совпал HMAC-хэш тела |
| `413` | `File too large. Max size: 5MB` | Образ больше 5 МБ |
| `503` | `Not enough memory, try again later` | Нет DMA-памяти |
| `500` | `Failed to start OTA` / `Failed to write OTA data` | Ошибка записи |

После неудачного OTA можно стереть OTA-метаданные:

```bash
idf.py -p COM29 erase-otadata
```

---

## Что ещё учесть {#notes}

- Все JSON-эндпоинты требуют `Content-Type: application/json`.
- Тело больше 2048 байт отклоняется до разбора JSON.
- `success: false` — это не всегда HTTP-ошибка. Смотрите `error`.
- Не ослабляйте `check_auth` и `um_trust_enforce` при добавлении новых
  эндпоинтов.
- Не логируйте токены, пароли и HMAC-ключи.
- Полный список маршрутов всегда можно получить из
  `um_webserver_start()` в `um_webserver.c`.

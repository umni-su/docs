---
title: um_backup
sidebar_label: Резервное копирование
sidebar_position: 7
description: "Модуль um_backup: выгрузка и восстановление файлов /spiffs по REST, admin-only."
---

Резервное копирование и восстановление файлов раздела `/spiffs` по REST.
Компонент собирается всегда, отдельного `UM_FEATURE_*` нет. Если веб-сервер
выключен, `um_backup_init()` ничего не делает.

Исходники: [`components/um_backup`](https://github.com/umni-su/umni-uni/tree/main/components/um_backup).

## Инициализация {#init}

```c
#include "um_backup.h"

um_webserver_start();
um_backup_init();                          /* регистрация /api/storage/*   */
um_webserver_register_static_fallback();   /* catch-all GET — последним    */
```

`um_backup_init()` вызывается после каждого `um_webserver_start()`: при
переподключении сети веб-сервер останавливается и стартует заново, а контексты
хендлеров освобождаются. Повторная регистрация идемпотентна.

## REST {#rest}

| Метод | URI | Назначение |
| --- | --- | --- |
| `GET` | `/api/storage/list` | Список файлов в корне `/spiffs` + занятое место |
| `GET` | `/api/storage/file?name=<file>` | Скачать файл (сырые байты) |
| `PUT` | `/api/storage/file?name=<file>` | Загрузить/заменить файл |
| `POST` | `/api/storage/format?confirm=FORMAT` | Отформатировать раздел |

Для профиля `umni-skud` доступны дополнительные разделы через query-параметр
`mount`: `mount=keys` — `/keys` (банки ключей `wiegand.txt`, `dallas.txt`),
`mount=events` — `/events` (сегменты журнала). Формат применяется к основному
разделу `/spiffs`; после загрузки ключей нужна перезагрузка устройства.

### Авторизация {#auth}

Только локальный администратор: `Authorization: Bearer <token>` или
`?token=<token>` (как у остальных `/api/*`). Peer-устройства по HMAC к
`/api/storage/*` **не допускаются**: используется raw-обёртка `um_webserver`,
которая проверяет только `check_auth()`.

Содержимое файлов в лог не пишется — только имя, размер и результат.

### Список файлов {#list}

```json
{
  "success": true,
  "data": {
    "mount": "/spiffs",
    "count": 2,
    "files": [
      { "name": "consts.json", "size": 412 },
      { "name": "trust.json", "size": 371 }
    ],
    "upload_max": 32768,
    "total": 165911,
    "used": 2100
  }
}
```

Служебные `*.bak` и `*.new` по умолчанию скрыты; показывать их можно через
`?all=1`. Скрытые имена, `*.tmp` и невалидные имена пропускаются.

### Скачивание {#download}

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
     -OJ "http://192.168.88.179/api/storage/file?name=consts.json"
```

Файл отдаётся как `application/octet-stream` с
`Content-Disposition: attachment`, чанками по 512 байт.

### Загрузка {#upload}

```bash
curl -s -X PUT -H "Authorization: Bearer $TOKEN" \
     --data-binary @consts.json \
     "http://192.168.88.179/api/storage/file?name=consts.json"
```

- максимум `32768` байт на файл;
- запись идёт по тому же протоколу, что у `um_storage`:
  `.tmp → fsync → .new → .bak/основной`;
- после восстановления конфигов **нужна перезагрузка**: компоненты держат
  состояние в RAM и читают файлы только при инициализации.

Ответ:

```json
{
  "success": true,
  "data": { "name": "consts.json", "size": 412, "need_reboot": true }
}
```

### Форматирование {#format}

Требует явного подтверждения: `?confirm=FORMAT` или заголовок
`X-UMNI-Confirm: FORMAT`. Без подтверждения возвращает `400`.

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
     "http://192.168.88.179/api/storage/format?confirm=FORMAT"
```

Удаляет **все** файлы раздела. NVS (Wi-Fi, логин/пароль администратора,
web-токен, настройки OpenTherm) не затрагивается. В degraded mode
(раздел не смонтирован) формат выполняет `esp_spiffs_format()` и монтирует ФС
заново; ответ содержит `need_reboot: true`.

::: warning Перед форматированием

Сначала выгрузите конфиги. `trust.json` содержит PSK локальных пар — это
единственная копия секретов; после форматирования peer-устройства придётся
спаривать заново.

:::

## Сценарий бэкапа {#scenario}

```bash
TOKEN=...; HOST=http://192.168.88.179; OUT=backup-$(date +%Y%m%d)
mkdir -p "$OUT"

curl -s -H "Authorization: Bearer $TOKEN" "$HOST/api/storage/list" | tee "$OUT/list.json"

for f in consts.json automations.json cron.json dio.json adc.json ntc.json \
         onewire.json rf433.json opencollectors.json trust.json; do
  curl -s -H "Authorization: Bearer $TOKEN" \
       -o "$OUT/$f" "$HOST/api/storage/file?name=$f"
done
```

Восстановление — теми же `PUT`-запросами и перезагрузка через `/api/reboot`.

---
title: um_webserver
sidebar_label: Веб-сервер и REST
sidebar_position: 15
slug: /umni-uni/modules/um-webserver
description: "Модуль um_webserver: HTTP-сервер, регистрация обработчиков, конверт ответа, авторизация и OTA."
---

HTTP-сервер на `esp_http_server`, на котором держится REST API, OTA и
веб-интерфейс. Модули не пишут ответы вручную: они регистрируют обработчик,
возвращают `cJSON`, а базовый слой формирует конверт, заголовки и коды ошибок.

Исходники: [`components/um_webserver`](https://github.com/umni-su/umni-uni/tree/main/components/um_webserver).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_WEBSERVER=y
```

## Запуск {/* #init */}

```c
um_webserver_mark_ota(); // до инициализации сети
// ... um_storage_init, um_nvs_init, um_trust_init ...
um_webserver_start();
```

`um_webserver_start()` поднимает сервер на порту 80 и регистрирует встроенные
эндпоинты. Регистрация пользовательских обработчиков допустима после старта.

## Модель обработчика {/* #handlers */}

GET-обработчик создаёт JSON и возвращает его через `*data`:

```c
static esp_err_t get_hello(httpd_req_t *req, cJSON **data)
{
    cJSON *json = cJSON_CreateObject();
    if (!json) return ESP_ERR_NO_MEM;

    cJSON_AddStringToObject(json, "message", "Hello");
    cJSON_AddNumberToObject(json, "value", 42);

    *data = json;
    return ESP_OK;
}

um_webserver_register_get("/api/hello", get_hello);
```

POST-обработчик получает разобранный `input` и формирует `output`:

```c
static esp_err_t post_echo(httpd_req_t *req, cJSON *input, cJSON **output)
{
    *output = cJSON_Duplicate(input, true);
    return *output ? ESP_OK : ESP_ERR_NO_MEM;
}

um_webserver_register_post("/api/echo", post_echo);
```

В обработчике **не нужно**:

- отправлять ответ через `httpd_resp_send*()`;
- выставлять `Content-Type`;
- добавлять обёртку `{"success":...}`.

Всё это делает базовый слой. Возвращайте `ESP_ERR_INVALID_ARG` для неверных
параметров и `ESP_ERR_NOT_FOUND`, если объект не найден.

## Формат ответа {/* #response */}

```json
{"success":true,"data":{...}}
```

```json
{"success":false,"error":"Invalid arguments"}
```

| Код | Когда |
| --- | --- |
| 200 | Успех |
| 400 | Неверный JSON, параметры или тело |
| 401 | Нет/неверный токен |
| 403 | Peer без нужного права |
| 404 | Неизвестный endpoint или объект |
| 500 | Внутренняя ошибка, `ESP_ERR_NO_MEM` |

## API {/* #api */}

Заголовок: `include/um_webserver.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_webserver_start(void)` | Запустить сервер |
| `esp_err_t um_webserver_stop(void)` | Остановить сервер |
| `um_webserver_register_get(uri, fn)` | Зарегистрировать GET |
| `um_webserver_register_post(uri, fn)` | Зарегистрировать POST |
| `um_webserver_register_put(uri, fn)` | Зарегистрировать PUT |
| `um_webserver_register_delete(uri, fn)` | Зарегистрировать DELETE |
| `um_webserver_mark_ota(void)` | Пометить старт как OTA-загрузку |
| `bool um_webserver_is_ota_in_progress(void)` | Идёт ли OTA |

`um_webserver_register_*` возвращает `ESP_ERR_NO_MEM`, если исчерпан лимит
`UM_WEBSERVER_MAX_URI_CTX` (34 обработчика).

## Авторизация {/* #auth */}

- **Bearer-токен:** `Authorization: Bearer <token>` или `?token=<token>`.
  Токен хранится в NVS (`httptoken`).
- **Admin-HMAC:** заголовки `X-UMNI-*` с `X-UMNI-Device: admin`; ключ —
  веб-серверный токен.
- **Peer-HMAC:** `X-UMNI-Device: <peer_id>` и подпись общим секретом из
  `um_trust`.
- **Режим конфигурации:** при замкнутой перемычке/входе конфигурации проверка
  токена обходится, о чём пишется warning в лог.

Права peer-а проверяет `um_trust_enforce()`. Подробности схемы подписи — в
[um_trust](/docs/umni-uni/modules/um-trust#signature).

## Эндпоинты {/* #endpoints */}

| Группа | Примеры |
| --- | --- |
| Система | `GET /api/systeminfo`, `GET /api/reboot` |
| Конфигурация | `GET/POST /api/configuration`, `GET /api/conf` |
| Настройки | `POST /api/settings` |
| Входы/выходы | `POST /api/switch`, `POST /api/beep`, `POST /api/state` |
| Автоматизации | `/api/automations` |
| Расписания | `GET/PUT /api/cron` |
| Константы | `/api/consts` |
| Журнал | `GET/DELETE /api/log` |
| Бэкап | `GET /api/storage/list`, `GET/PUT /api/storage/file`, `POST /api/storage/format` |
| Доверие | `/api/trust/*` |
| OTA | `POST /api/ota/update` |

Полные тела запросов и ответы — в разделе
[REST API](/docs/umni-uni/rest-api). Там же описаны лимит тела 2048 байт и
особенности peer-доступа.

## OTA {/* #ota */}

`POST /api/ota/update` принимает образ потоком, максимум 5 МБ. Для admin-HMAC
клиент обязан прислать `X-UMNI-Body-SHA256`: подпись проверяется по хэшу до
чтения тела, затем поток сверяется с ожидаемым SHA256. При несовпадении OTA
прерывается с `Body hash mismatch`.

## Ограничения {/* #limitations */}

- **JSON-тело до 2048 байт.** Для `POST`/`PUT` большее тело отклоняется.
- **Максимум 34 URI.** Каждый зарегистрированный путь занимает слот.
- **Только HTTP.** TLS на устройстве не терминируется; для защищённого доступа
  используйте VPN или reverse proxy.
- **SSE нет.** Состояние запрашивается через `POST /api/state`; постоянного
  потока событий в текущей прошивке нет.
- **Блокирующие обработчики.** Долгие операции (OTA, вызов peer) занимают
  рабочий поток сервера.

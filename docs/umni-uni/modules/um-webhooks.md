---
title: um_webhooks
sidebar_label: Вебхуки
sidebar_position: 13
description: "Модуль um_webhooks: HTTP и HTTPS POST/GET, очередь отправки, URL из NVS, таймауты и проверка сертификатов."
---

Отправка событий устройства на внешний HTTP-сервис. Поддерживаются GET и POST,
JSON-строка или объект `cJSON`, HTTP и HTTPS. URL и признак включения хранятся
в NVS.

Исходники: [`components/um_webhooks`](https://github.com/umni-su/umni-uni/tree/main/components/um_webhooks).

## Включение {#enable}

```ini
CONFIG_UM_FEATURE_WEBHOOKS=y
```

Настройки:

| Ключ NVS | Смысл |
| --- | --- |
| `whk` | Вебхуки включены (`1`/`0`) |
| `whkurl` | Полный URL, включая `http://` или `https://` |

Изменить их можно через `POST /api/settings` (секция `webhook`) или напрямую
через `um_nvs_set_webhooks_enabled()` / `um_nvs_set_webhooks_url()`.

```json
POST /api/settings
{"setting": "webhook", "values": {"en": true, "url": "https://example.com/hook"}}
```

Прочитать текущие значения: `GET /api/configuration` → `webhook_en`,
`webhook_url`.

URL валидируется: только `http://`/`https://` с непустым хостом, без пробелов,
до 1023 байт. Пустая строка удаляет URL.

В приложении UMNI Uni те же настройки доступны на вкладке «Вебхуки» в разделе
настроек устройства, там же есть кнопка тестовой отправки.

## API {#api}

Заголовок: `include/um_webhooks.h`.

| Функция | Описание |
| --- | --- |
| `esp_err_t um_webhooks_init(void)` | Создать очередь и фоновую задачу; вызывается лениво при первом включённом событии |
| `bool um_webhooks_is_enabled(void)` | Включены ли вебхуки |
| `char *um_webhooks_get_url(void)` | URL из NVS, освободить `free()` |
| `bool um_webhooks_validate_url(const char *url)` | Проверка `http(s)://host` |
| `esp_err_t um_webhooks_get(query)` | GET с параметрами в строке запроса |
| `esp_err_t um_webhooks_post_string(json)` | POST с готовой JSON-строкой |
| `esp_err_t um_webhooks_post_json(cJSON *json)` | POST с объектом `cJSON` |
| `esp_err_t um_webhooks_send_sync(json, ms)` | Синхронная отправка (тест) |
| `..._get_timeout(query, ms)` | GET с явным таймаутом |
| `..._post_string_timeout(json, ms)` | POST-строка с таймаутом |
| `..._post_json_timeout(json, ms)` | POST-объект с таймаутом |

```c
if (um_webhooks_is_enabled()) {
    cJSON *data = cJSON_CreateObject();
    cJSON_AddStringToObject(data, "event", "device_startup");
    cJSON_AddNumberToObject(data, "uptime", (double)(esp_timer_get_time() / 1000000));
    cJSON_AddStringToObject(data, "status", "online");

    um_webhooks_post_json(data);
    cJSON_Delete(data);
}
```

`um_webhooks_post_json()` не освобождает объект — это делает вызывающий.
`timeout_ms = 0` означает значение по умолчанию (5 с).

## Очередь и память {#runtime}

- Очередь — 16 слотов по 384 байта (≈6 КБ). Создаётся **лениво**: только при
  первом событии, когда вебхуки включены. Пока галочка выключена, ни очередь,
  ни задача `um_webhook` (стек 8 КБ) не выделяются.
- Payload одного события ограничен 383 байтами (типовое событие датчика ~190 Б).
- Публикаторы не блокируются сетью: строка копируется в очередь, отправкой
  занимается фоновая задача `um_webhook`.
- При переполнении событие отбрасывается с предупреждением в лог; очередь не
  растёт.
- Перед постановкой в очередь и перед TLS-отправкой проверяется свободный heap.
  При нехватке памяти событие пропускается без abort.
- HTTP-клиент использует буферы 1024/2048, keep-alive выключен.
- При ошибке доставки — один повтор через 1 с.
- При выключенных вебхуках POST сразу возвращает `ESP_OK` без сети; воркер
  не создаётся до первого включённого события.
- Пустой или невалидный URL — событие отбрасывается с записью в лог.

## Payload {#payload}

Событие датчика:

```json
{
  "device": "umni-c1-a1b2c3",
  "timestamp": 1730000000000,
  "event": "sensor_changed",
  "capability": "onewire",
  "serial": "28FF64A1B2C3D4E5",
  "identifier": "28FF64A1B2C3D4E5",
  "value": 23.5
}
```

- `timestamp` — epoch в миллисекундах; без синхронизации NTP — uptime в мс;
- `serial` — `null` для датчиков и линий без серийного номера;
- `identifier` — серийный номер, при его отсутствии — имя capability;
- `value` — число (`0`/`1` для дискретных входов и выходов).

Вебхуки отправляются для 1-Wire, NTC, AI1/AI2, дискретных входов и выходов,
OpenCollectors, RF433 и OpenTherm. Тестовая отправка содержит
`"event": "test"`.

## Фильтрация в прошивке {#filter}

`publish_sensor_data()` в `main/main.c` не ставит в очередь syslog/webhook
неизменные значения периодических датчиков:

- 1-Wire и NTC — порог **0.1 °C**;
- AI — порог **41 отсчёт** (~1 % от 12-битного ADC);
- при отсутствии изменений — heartbeat раз в **5 минут**.

Фильтр стоит на пути в `syslog`/`webhook`: шина событий не фильтруется,
поэтому `um_automations` и peer-синхронизация получают события с прежней
частотой, а stale-логика (180 с / 90 с) не меняется.

## Тестовая отправка {#test}

```http
POST /api/webhooks/test
```

Синхронно отправляет тестовый payload на сохранённый URL. Успех — только при
HTTP 2xx. Эндпоинт защищён административной авторизацией `um_webserver` и
доступен при `CONFIG_UM_FEATURE_WEBHOOKS=y`.

## HTTPS и сертификаты {#https}

Для `https://`-URL в `esp_http_client` подставляется
`.crt_bundle_attach = esp_crt_bundle_attach`. В проекте выбран публичный набор
`CONFIG_MBEDTLS_CERTIFICATE_BUNDLE_DEFAULT_CMN`: Let's Encrypt, DigiCert,
Sectigo/Comodo, GlobalSign, Google Trust и другие публичные CA.

Следствия:

- вебхуки на публичные сервисы работают;
- самоподписные сертификаты и внутренние CA **не проходят** проверку
  (`MBEDTLS_ERR_X509_CERT_VERIFY_FAILED`);
- для внутреннего CA нужен свой `cert_pem` либо собственный бандл
  (`CONFIG_MBEDTLS_CERTIFICATE_BUNDLE_DEFAULT_NONE` +
  `CONFIG_MBEDTLS_CUSTOM_CERTIFICATE_BUNDLE`).

`skip_cert_common_name_check` оставлен для совместимости с частью серверов, но
подмену сертификата не разрешает: цепочка всё равно должна сходиться к CA из
бандла.

## Ограничения {#limitations}

- **Один URL.** Нельзя настроить несколько получателей одновременно.
- **Нет подписи.** В отличие от syslog и `um_trust`, тело вебхука не
  подписывается; используйте HTTPS и секрет в URL/заголовке на стороне сервера.
- **Доставка не гарантируется.** Есть один повтор; при недоступном сервере
  событие теряется, а не копится в памяти.
- **TLS требует памяти.** HTTPS-соединение заметно дороже HTTP по heap и времени;
  при низком heap отправка пропускается.
- **Самоподписные сертификаты не поддерживаются** без пересборки с другим
  бандлом.

---
title: um_webhooks
sidebar_label: Вебхуки
sidebar_position: 13
slug: /umni-uni/modules/um-webhooks
description: "Модуль um_webhooks: HTTP и HTTPS POST/GET, URL из NVS, таймауты и проверка сертификатов."
---

Отправка событий устройства на внешний HTTP-сервис. Поддерживаются GET и POST,
JSON-строка или объект `cJSON`, HTTP и HTTPS. URL и признак включения хранятся
в NVS.

Исходники: [`components/um_webhooks`](https://github.com/umni-su/umni-uni/tree/main/components/um_webhooks).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_WEBHOOKS=y
```

Настройки:

| Ключ NVS | Смысл |
| --- | --- |
| `whk` | Вебхуки включены (`1`/`0`) |
| `whkurl` | Полный URL, включая `http://` или `https://` |

Изменить их можно через `POST /api/settings` (секция `webhooks`) или напрямую
через `um_nvs_set_webhooks_enabled()` / `um_nvs_set_webhooks_url()`.

## API {/* #api */}

Заголовок: `include/um_webhooks.h`.

| Функция | Описание |
| --- | --- |
| `bool um_webhooks_is_enabled(void)` | Включены ли вебхуки |
| `char *um_webhooks_get_url(void)` | URL из NVS, освободить `free()` |
| `esp_err_t um_webhooks_get(query)` | GET с параметрами в строке запроса |
| `esp_err_t um_webhooks_post_string(json)` | POST с готовой JSON-строкой |
| `esp_err_t um_webhooks_post_json(cJSON *json)` | POST с объектом `cJSON` |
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
`timeout_ms = 0` означает значение по умолчанию.

## HTTPS и сертификаты {/* #https */}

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

## Поведение в прошивке {/* #runtime */}

- При выключенных вебхуках POST/GET сразу возвращают `ESP_OK` без сети.
- Пустой URL — ошибка `ESP_ERR_INVALID_STATE` с записью в лог.
- Основной путь — `um_webhooks_post_string_timeout(data, 2000)` из задачи
  датчиков для событий с `use_webhooks`: событие отправляется с таймаутом 2 с.
- HTTP-клиент блокирующий: вызов занимает задачу до ответа или таймаута.

## Ограничения {/* #limitations */}

- **Нет очереди и повторов.** Неудачная отправка не ставится в очередь.
- **Нет подписи.** В отличие от syslog и `um_trust`, тело вебхука не
  подписывается; используйте HTTPS и секрет в URL/заголовке на стороне сервера.
- **Один URL.** Нельзя настроить несколько получателей одновременно.
- **TLS требует памяти.** HTTPS-соединение заметно дороже HTTP по heap и времени.
- **Самоподписные сертификаты не поддерживаются** без пересборки с другим
  бандлом.

---
title: um_wifi
sidebar_label: Wi-Fi
sidebar_position: 10
description: "Модуль um_wifi: режимы STA, AP и AP+STA, DHCP и статический IP, события подключения."
---

Универсальный компонент Wi-Fi для ESP-IDF: клиент (STA), точка доступа (AP) и
одновременный режим AP+STA. Поддерживает DHCP и статический IP, автоматическое
переподключение STA и публикует события в шину `um_events`.

Исходники: [`components/um_wifi`](https://github.com/umni-su/umni-uni/tree/main/components/um_wifi).

## Включение {#enable}

```ini
CONFIG_UM_FEATURE_WIFI=y
```

Пины и параметры точки доступа задаются профилем устройства и NVS; отдельных
GPIO-настроек у компонента нет.

## Инициализация {#init}

```c
#include "um_wifi.h"

static void wifi_start(void)
{
    um_wifi_config_t config = {
        .mode = UM_WIFI_MODE_STA,
        .ip_mode = UM_WIFI_IP_DHCP,
        .hostname = "umni-c1-a1b2c3",
        .sta = {
            .ssid = "HomeNetwork",
            .password = "SecurePass123",
            .timeout_s = 10
        }
    };

    um_wifi_init(&config); // блокирует задачу примерно на 2 с
}
```

`UM_WIFI_MODE_NULL` (или `NULL` в аргументе) отключает Wi-Fi: при повторном
вызове компонент снимает обработчики событий, останавливает драйвер и удаляет
`esp_netif`. Поля `ip`, `netmask`, `gateway` и `dns` используются только при
`UM_WIFI_IP_STATIC`.

`hostname` применяется к STA-интерфейсу до старта DHCP-клиента и уходит в
DHCP-опцию 12 (имя в аренде роутера) и в mDNS. Максимум 32 байта. Если не
задавать поле, останется `CONFIG_LWIP_LOCAL_HOSTNAME` (в прошивке —
`umni-uni`).

При `UM_WIFI_IP_STATIC` компонент проверяет адреса и применяет DNS. Если
ip/netmask/gateway пустые или невалидные, пишется предупреждение и интерфейс
поднимается по DHCP — устройство не остаётся без сети.

## Режимы {#modes}

| Режим | Что делает |
| --- | --- |
| `UM_WIFI_MODE_STA` | Подключается к внешней точке доступа |
| `UM_WIFI_MODE_AP` | Поднимает собственную сеть |
| `UM_WIFI_MODE_APSTA` | Одновременно клиент и точка доступа |
| `UM_WIFI_MODE_NULL` | Wi-Fi выключен |

Для AP:

```c
um_wifi_config_t ap = {
    .mode = UM_WIFI_MODE_AP,
    .ip_mode = UM_WIFI_IP_STATIC,
    .ip = "192.168.4.1",
    .netmask = "255.255.255.0",
    .gateway = "192.168.4.1",
    .ap = {
        .ssid = "UMNI-AP",
        .password = "12345678", // пустая строка = открытая сеть
        .channel = 6,
        .max_connections = 4,
        .hidden = false
    }
};
um_wifi_init(&ap);
```

AP всегда работает на `192.168.4.1`: поля `ip`, `netmask`, `gateway` и
`dns` для AP-интерфейса **не применяются**. SSID точки доступа в прошивке
берётся из hostname устройства (см. `um_network`), а пароль — из пароля STA
(пустой пароль = открытая сеть). В режиме конфигурации AP открыта.

## API {#api}

Заголовок: `include/um_wifi.h`.

| Функция | Описание |
| --- | --- |
| `void um_wifi_init(um_wifi_config_t *config)` | Инициализация; `NULL` — режим NULL |
| `void um_wifi_reinit(um_wifi_config_t *config)` | Переинициализация с новым конфигом |
| `void um_wifi_disconnect(void)` | Остановить текущие соединения |
| `bool um_wifi_is_sta_connected(void)` | Есть ли подключение STA |
| `char *um_wifi_get_sta_ip(void)` | IP STA, освободить `free()` |
| `char *um_wifi_get_ap_ip(void)` | IP AP, освободить `free()` |
| `char *um_wifi_get_mac(um_wifi_mode_t iface)` | MAC интерфейса, освободить `free()` |
| `wifi_ap_record_t *um_wifi_scan(uint16_t *count)` | Сканирование, освободить `free()` |

```c
if (um_wifi_is_sta_connected()) {
    char *ip = um_wifi_get_sta_ip();
    ESP_LOGI("wifi", "STA IP: %s", ip ? ip : "none");
    free(ip);
}
```

## События {#events}

| Событие | Когда |
| --- | --- |
| `UMNI_EVENT_WIFI_CONNECTED` | STA подключилась или получила IP |
| `UMNI_EVENT_WIFI_DISCONNECTED` | STA потеряла соединение или клиент AP отключился |

При обрыве STA обработчик автоматически вызывает `esp_wifi_connect()`, поэтому
переподключение не требует внешнего кода. События публикуются и при старте AP,
и при подключении клиента к AP.

## REST {#rest}

Список сетей отдаёт `GET /api/wifi/scan` (см.
[REST API](/docs/umni-uni/rest-api/#wifi-scan)). Настройки сети сохраняются через
`POST /api/settings` и `POST /api/configuration`.

## Ограничения {#limitations}

- **`um_wifi_init()` блокирует задачу на ~2 секунды.** Не вызывайте его из
  обработчиков событий и таймеров.
- **Нет автоматического fallback на AP.** Если STA не подключилась, режим
  остаётся прежним.
- **`timeout_s` не используется.** Поле хранится в конфиге, но текущая
  реализация не ограничивает им ожидание подключения.
- **Повторная инициализация.** `um_wifi_reinit()` останавливает драйвер, снимает
  обработчики событий, удаляет `esp_netif` и поднимает Wi-Fi заново. Это заметная
  пауза; при штатной смене настроек через REST прошивка всё равно перезагружается.
- **AP только на 192.168.4.1.** Адрес точки доступа не конфигурируется; статические
  поля конфига для AP игнорируются.
- **Секреты в открытом виде.** SSID и пароль лежат в NVS без шифрования.

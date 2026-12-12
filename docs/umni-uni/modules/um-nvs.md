---
title: um_nvs
sidebar_label: NVS
sidebar_position: 5
description: "Модуль um_nvs: ключи, значения по умолчанию, типизированные геттеры и сеттеры NVS."
---

Обёртка над NVS ESP-IDF для настроек устройства. Компонент хранит сетевые
параметры, уставки OpenTherm, состояния выходов, токен веб-сервера и служебные
флаги в одном пространстве имён `um_nvs`.

Исходники: [`components/um_nvs`](https://github.com/umni-su/umni-uni/tree/main/components/um_nvs).

## Инициализация {#init}

```c
#include "um_nvs.h"

void app_main(void)
{
    ESP_ERROR_CHECK(um_nvs_init()); // открывает namespace "um_nvs"
    // ...
}
```

`um_nvs_init()` открывает namespace `um_nvs` и при отсутствии имени генерирует
hostname из MAC. Это имя используется как DHCP-hostname (опция 12, имя в аренде
роутера), mDNS-имя и SSID точки доступа. Остальные ключи не создаются заранее:
типизированные геттеры возвращают значение по умолчанию, пока ключ не записан.
Вызывайте `um_nvs_init()` до `um_storage_init()`, `um_trust_init()`, `um_ot_init()`
и чтения любых настроек.

## Ключи {#keys}

| Ключ | Смысл | По умолчанию |
| --- | --- | --- |
| `name` | Hostname устройства (DHCP, mDNS, SSID AP) | генерируется из MAC |
| `title` | Отображаемое имя | — |
| `admusr`, `admpwd` | Логин и пароль администратора | — |
| `ntp` | NTP-сервер | `0.ru.pool.ntp.org` |
| `tz` | Часовой пояс | `MSK-3` |
| `nwmode` | Сетевой режим: 0 none, 1 eth, 2 Wi-Fi AP, 3 Wi-Fi STA | `1` |
| `stname`, `stpwd` | SSID и пароль Wi-Fi STA | — |
| `wip`, `wnm`, `wgw`, `wdns` | Статический IP Wi-Fi | — |
| `eip`, `enm`, `egw`, `edns` | Статический IP Ethernet | — |
| `httptoken` | Bearer-токен веб-сервера | — |
| `sockp` | Порт syslog | `514` |
| `oten` | OpenTherm включён | `0` |
| `otch`, `otch2` | Разрешение CH и CH2 | `1` / `0` |
| `ottbsp`, `otdhwsp` | Уставки CH и DHW, °C | `45` / `60` |
| `otdhw`, `otcol`, `ototc` | DHW, cooling, OTC | `1` / `0` / `0` |
| `otmod`, `othcr` | Модуляция, кривая нагрева | `99` / `0` |
| `outputs` | Битовая маска состояний выходов | `0` |
| `ocols` | Битовая маска состояний OC1/OC2 | — |
| `whk`, `whkurl` | Вебхуки включены и URL | `0` / — |
| `autdis` | Автоматизации выключены (централизованное управление) | `0` |

Полный список констант — в `include/um_nvs.h`
(`UM_NVS_KEY_*`, `UM_NVS_DEFAULT_*`).

`um_nvs_initialize_with_defaults()` в прошивке **не вызывается**: набор
«по умолчанию» из таблицы выше — это значения `UM_NVS_DEFAULT_*`, которые
подставляет каждый геттер, а не записи в NVS. Поэтому `GET /api/settings`
показывает `null` для незаданных ключей. Исключение — часовой пояс:
`um_helpers_apply_timezone()` при отсутствии `tz` применяет и **сохраняет**
`MSK-3`, иначе newlib считал время по UTC и расписание `um_cron` сдвигалось на
часовой пояс.

## Типизированные геттеры и сеттеры {#typed}

```c
char *hostname = NULL;
if (um_nvs_get_hostname(&hostname) == ESP_OK && hostname) {
    printf("hostname: %s\n", hostname);
    free(hostname); // строка выделена в куче
}

bool ot_enabled = false;
um_nvs_get_ot_enabled(&ot_enabled);

um_nvs_set_ot_ch_setpoint(55);
um_nvs_set_timezone("MSK-3");
```

Строковые геттеры (`*_get_hostname`, `*_get_wifi_sta_ssid`, `*_get_ot...`,
`*_get_webhooks_url` и т. п.) выделяют память под строку. Всегда освобождайте
результат через `free()`; при ошибке указатель выставляется в `NULL`.

## Общий доступ {#generic}

| Функция | Назначение |
| --- | --- |
| `um_nvs_open(name)` / `um_nvs_close()` | Открыть своё пространство имён |
| `um_nvs_read_i8/i16/i64/u16/str/str_len` | Чтение значений |
| `um_nvs_write_i8/i16/i64/u16/str` | Запись значений |
| `um_nvs_delete_key(key)` | Удалить ключ |
| `um_nvs_erase()` | Очистить текущий namespace |
| `um_nvs_initialize_with_defaults()` | Заполнить отсутствующие ключи |
| `um_nvs_is_installed()` | Проверить, что обязательные учётные данные заданы |

Открыт может быть только один namespace: `um_nvs_open()` закрывает предыдущий.
Не открывайте `um_nvs` повторно из фоновой задачи без необходимости.

## Флаг `autdis` {#autdis}

`autdis = 1` означает, что устройство управляется централизованно и локальные
автоматизации запускать не нужно. Отсутствующий ключ трактуется как `0`,
поэтому старые устройства после OTA продолжают работать без миграции.

```c
bool disabled = false;
um_nvs_get_automations_disabled(&disabled); // нет ключа → false
um_nvs_set_automations_disabled(true);
```

Подробнее — в разделе
[Автоматизации](/docs/umni-uni/modules/um-automations/#central).

## Ограничения {#limitations}

- **Размер раздела.** В `partitions.csv` под NVS отведено 24 КБ (`0x6000`).
  Крупные строки и журналы в NVS не храните.
- **Нет версионирования схемы.** Новые ключи добавляются с значениями по
  умолчанию; переименование ключа требует миграции.
- **Секреты лежат открыто.** Токен веб-сервера и пароли не шифруются на уровне
  компонента: защита — только физический доступ к flash.
- **Один namespace за раз.** Общий геттер/сеттер работает с последним открытым
  namespace, а не с `um_nvs` автоматически.

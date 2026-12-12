---
title: um_ethernet
sidebar_label: Ethernet
sidebar_position: 11
description: "Модуль um_ethernet: W5500 по SPI, DHCP и статический IP, события подключения."
---

Проводной сетевой интерфейс на W5500 по SPI. Компонент инициализирует драйвер
Ethernet, создаёт `esp_netif`, применяет DHCP или статический IP и публикует
события подключения.

Исходники: [`components/um_ethernet`](https://github.com/umni-su/umni-uni/tree/main/components/um_ethernet).

## Включение {#enable}

```ini
CONFIG_UM_FEATURE_ETHERNET=y
```

Пины SPI и CS задаются профилем устройства в `configs/sdkconfig.defaults.*`;
отдельных `UM_CFG_ETH_*`-опций у компонента нет.

## Инициализация {#init}

```c
#include "um_ethernet.h"

void app_main(void)
{
    um_ethernet_init(NULL); // DHCP

    um_eth_config_t static_cfg = {
        .mode = UM_ETH_MODE_STATIC,
        .hostname = "umni-c1-a1b2c3",
        .ip = "192.168.1.100",
        .netmask = "255.255.255.0",
        .gateway = "192.168.1.1",
        .dns = "8.8.8.8"
    };
    // um_ethernet_init(&static_cfg);
}
```

`NULL` означает DHCP — при этом сбрасываются и ранее заданные статические поля.
При `UM_ETH_MODE_STATIC` компонент проверяет ip/netmask/gateway и применяет DNS;
если адреса пустые или невалидные, пишется предупреждение и запускается DHCP.
`hostname` задаётся до старта DHCP-клиента и уходит в DHCP-опцию 12 (имя в аренде
роутера) и mDNS.

## API {#api}

Заголовок: `include/um_ethernet.h`.

| Функция | Описание |
| --- | --- |
| `void um_ethernet_init(um_eth_config_t *config)` | Запустить Ethernet; `NULL` — DHCP |
| `void um_ethernet_reinit(um_eth_config_t *config)` | Остановить и запустить с новым конфигом |
| `void um_ethernet_stop(void)` | Остановить драйвер |
| `char *um_ethernet_get_ip(void)` | Текущий IP, освободить `free()` |

```c
char *ip = um_ethernet_get_ip();
if (ip) {
    ESP_LOGI("eth", "IP: %s", ip);
    free(ip);
}
```

## События {#events}

| Событие | Когда |
| --- | --- |
| `UMNI_EVENT_ETH_CONNECTED` | Получен IP-адрес |
| `UMNI_EVENT_ETH_DISCONNECTED` | Драйвер сообщил об обрыве |

Событие `ETH_CONNECTED` привязано к `IP_EVENT_ETH_GOT_IP`, а не к линку:
link-up без выдачи адреса его не порождает.

## Поведение {#behavior}

- `um_ethernet_init()` вызывает `ESP_ERROR_CHECK` на инициализации драйвера:
  ошибка SPI/чипа приводит к abort, а не к мягкому отказу.
- При `UM_ETH_MODE_STATIC` DHCP-клиент останавливается, адрес и DNS задаются
  вручную. Невалидный/неполный статический конфиг откатывается на DHCP.
- `um_ethernet_reinit()` останавливает порты, удаляет `esp_netif` и драйвер,
  затем поднимает интерфейс заново. `NULL` сбрасывает конфиг на DHCP.
- Если Ethernet выключен в профиле, `um_network_init()` поднимает Wi-Fi.

## Ограничения {#limitations}

- **Событие только по IP.** Нет отдельного события «линк поднялся/упал».
- **Один порт.** Компонент берёт первый найденный Ethernet-интерфейс.
- **Нет hot-plug переинициализации.** После замены кабеля или модуля надёжнее
  перезагрузить устройство.
- **DNS только для static.** При DHCP серверы DNS приходят от DHCP и вручную
  не переопределяются.

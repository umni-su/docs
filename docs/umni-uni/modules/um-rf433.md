---
title: um_rf433
sidebar_label: RF433
sidebar_position: 24
slug: /umni-uni/modules/um-rf433
description: "Модуль um_rf433: приёмник 433 МГц, датчики, поиск, конфигурация и события."
---

Приёмник сигналов 433 МГц для датчиков движения, дверей, протечки, дыма и
пультов. Компонент хранит список разрешённых датчиков в `/spiffs/rf433.json`,
отслеживает их состояние и публикует события.

Исходники: [`components/um_rf433`](https://github.com/umni-su/umni-uni/tree/main/components/um_rf433).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_RF433=y
CONFIG_UM_CFG_RF433_DATA_GPIO=27
```

Максимум датчиков — `UM_RF433_MAX_SENSORS = 32`, одновременно в поиске — 5.

## Инициализация {/* #init */}

```c
#include "um_rf433.h"

void app_main(void)
{
    um_rf_433_init();
}
```

`um_rf_433_init()` настраивает GPIO, создаёт очередь фронтов и worker-задачу
разбора протокола. Конфиг загружается отдельно:

```c
um_rf433_config_load();
```

## API {/* #api */}

Заголовок: `include/um_rf433.h`.

| Функция | Описание |
| --- | --- |
| `void um_rf_433_init(void)` | Запустить приёмник |
| `void um_rf433_activale_search(void)` | Включить режим поиска |
| `void um_rf433_clear_search(void)` | Выключить поиск и очистить список |
| `short um_rf433_get_array_length(devices, max)` | Длина массива |
| `short um_rf433_get_existing_index(devices, serial, max)` | Индекс по серийнику |

Имя `um_rf433_activale_search()` — историческая опечатка в публичном API.

## Конфигурация {/* #config */}

Заголовок `include/um_rf433_config.h`, файл `/spiffs/rf433.json`:

```json
{
  "devices": [
    {
      "serial": 123456,
      "type": 1,
      "label": "Входная дверь",
      "alarm": true
    }
  ]
}
```

| Поле | Смысл |
| --- | --- |
| `serial` | Серийный номер датчика |
| `type` | 1 motion, 2 door, 3 water, 4 remote, 5 smoke, 20 other |
| `label` | Подпись |
| `alarm` | Флаг тревоги; сохраняется и отдаётся в конфиге, но в текущей логике не влияет на публикацию события |

```c
um_rf433_config_add_device(0x123456, UM_RF433_TYPE_DOOR_SENSOR,
                           "Входная дверь", true);
um_rf433_config_update_device(0x123456, UM_RF433_TYPE_DOOR_SENSOR,
                              "Ворота", false);
um_rf433_config_remove_device(0x123456);
```

Все три функции сразу меняют runtime-массив и сохраняют файл.

## Поиск новых датчиков {/* #search */}

```c
um_rf433_activale_search();

// Найти сработавший датчик в rf_scanned_devices[]
// ...

um_rf433_clear_search();
```

В режиме поиска неизвестные серийники не отбрасываются, а складываются в
`rf_scanned_devices[]`. После добавления датчик начинает обрабатываться как
обычный.

## События {/* #events */}

| Событие | Когда |
| --- | --- |
| `UMNI_EVENT_SENSOR_CHANGED` | Срабатывание известного датчика; capability `rf433`, `serial` — hex |
| `UM_EVENT_RF433_SCAN` | Новый датчик в режиме поиска |

Для срабатывания используется дебаунсинг: изменение состояния принимается,
если с прошлого пакета прошло больше ~200 мс.

## REST {/* #rest */}

- `POST /api/rf/scan` с `{"mode":true|false}` — включить/выключить поиск.
- `GET /api/conf?section=rf433` — список датчиков и их состояние.
- `POST /api/configuration` — добавить, изменить или удалить датчик.

Peer-доступ к сканированию — по праву `rf433`. См.
[REST API](/docs/umni-uni/rest-api#rf-scan).

## Особенность приёмника {/* #receiver */}

В `managed_components/sazanof__rf433_receiver` локально исправлен ISR: вместо
создания задачи на каждый фронт он кладёт метку времени в очередь
`RF433_EDGE_QUEUE_LEN = 128`, а протокол разбирает один постоянный worker. Без
этой правки возможны фрагментация heap и падения по OOM.

`managed_components/` не версионируется. После переустановки зависимостей
правку нужно перенести в upstream или завендорить компонент.

## Ограничения {/* #limitations */}

- **Только приём.** Передатчик и отправка команд не поддерживаются.
- **Один GPIO.** Помехи и потеря пакетов возможны; состояние подтверждается
  несколькими пакетами.
- **Список датчиков вручную.** Неизвестные серийники игнорируются вне режима
  поиска.
- **`type` и `label` не попадают в runtime.** При загрузке в память переносятся
  только `serial` и `alarm`; тип и подпись остаются в JSON и отдаются через
  `/api/conf`.
- **Локальная правка зависимости.** Обновление `sazanof/rf433_receiver` может
  вернуть старую проблему с ISR.
- **Нет истории.** Значения не пишутся в `um_store`.

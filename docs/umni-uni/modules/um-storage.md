---
title: um_storage
sidebar_label: SPIFFS
sidebar_position: 6
slug: /umni-uni/modules/um-storage
description: "Модуль um_storage: монтирование SPIFFS, JSON-конфиги, .bak-протокол записи и восстановление после сбоев."
---

Файловое хранилище прошивки. Монтирует раздел SPIFFS в `/spiffs` и даёт набор
функций для чтения, записи и восстановления файлов. В `/spiffs` лежат только
конфиги (`automations.json`, `cron.json`, `consts.json`, `trust.json`,
`dio.json`, `onewire.json`, `ntc.json`, `adc.json`, `rf433.json`,
`opencollectors.json`). Журнала `umlog.*` больше нет — `um_log` держит данные
только в RAM.

Исходники: [`components/um_storage`](https://github.com/umni-su/umni-uni/tree/main/components/um_storage).

## Инициализация {/* #init */}

```c
#include "um_storage.h"

void app_main(void)
{
    esp_err_t err = um_storage_init("/spiffs", NULL, 8, false);
    if (err != ESP_OK) {
        /* degraded mode: конфиги недоступны, устройство работает на дефолтах */
    }
}
```

Параметры:

| Параметр | Обычное значение | Смысл |
| --- | --- | --- |
| `base_path` | `"/spiffs"` | Точка монтирования |
| `partition_label` | `NULL` | Искать раздел по подтипу `spiffs` |
| `max_files` | `8` | Максимум одновременно открытых файлов |
| `format_if_mount_failed` | `false` | **Не** форматировать повреждённый раздел молча |

В `partitions.csv` раздел называется `storage`, подтип `spiffs`, размер
`0x2E000` (184 КБ).

Политика монтирования:

1. Пустой раздел (всё `0xFF`) форматируется автоматически — это первый запуск.
2. Повреждённый раздел **не форматируется** в `um_storage_init()`.
   `main.c` считает неудачные монтирования в NVS (`fsfail`) и после
   `CONFIG_UM_CFG_FS_AUTO_FORMAT_AFTER` попыток (по умолчанию 2) форматирует
   раздел через `um_storage_format()`. До этого устройство работает в degraded
   mode: сеть, веб-сервер и `/api/storage/*` доступны, компоненты стартуют с
   дефолтами.
3. После успешного монтирования один раз выполняется `esp_spiffs_check()`
   (boot check). В рабочем режиме `check` не вызывается.

Вызывайте `um_storage_init()` до `um_consts_init()`, `um_trust_init()`,
`um_automations_init()` и `um_cron_init()`.

## Протокол записи {/* #write */}

`um_storage_write_file()` и `um_storage_write_json()` пишут через три шага:

```text
path.tmp  -> fsync -> path.new -> path.bak (старая версия) -> path
```

- `.tmp` — черновик; при старте удаляется;
- `.new` — маркер завершённой записи (появляется только после `fsync`);
- `.bak` — предыдущая версия, хранится постоянно.

Восстановление при старте (`um_storage_recover_files()`):

| Состояние | Действие |
| --- | --- |
| есть `.tmp` | удалить (запись не завершена) |
| `.new` есть, основной файл отсутствует/пуст | переименовать `.new` → основной |
| `.new` есть, основной файл валиден | удалить `.new` как устаревший |
| `.bak` есть, основной файл отсутствует/пуст | восстановить из `.bak` |
| `.bak` есть, основной файл валиден | оставить как предыдущую версию |

`um_storage_read_json_string()` читает основной файл, затем `.bak`, и
возвращает первый **валидный JSON**. Это даёт прозрачный fallback всем
компонентам без изменения их кода.

:::warning[SPIFFS не даёт атомарности уровня ФС]

Протокол ограничивает потерю одной последней записью на файл. Если раздел
целиком перестал монтироваться, нужен внешний бэкап (`um_backup`) или
пересоздание раздела.

:::

## API {/* #api */}

Заголовок: `include/um_storage.h`.

| Функция | Описание |
| --- | --- |
| `um_storage_init(base, label, max_files, format)` | Смонтировать SPIFFS |
| `um_storage_deinit(label)` | Размонтировать раздел (без ограничения времени) |
| `um_storage_shutdown(timeout_ms)` | Запретить записи, дождаться текущей, размонтировать |
| `um_storage_is_mounted()` | Смонтирована ли ФС |
| `um_storage_lock()` / `um_storage_unlock()` | Мьютекс для внешних писателей |
| `um_storage_file_exists(path)` | Проверить наличие файла |
| `um_storage_read_file(path, buf, size)` | Прочитать файл в буфер |
| `um_storage_write_file(path, data)` | Безопасно перезаписать файл строкой |
| `um_storage_append_file(path, data)` | Дописать строку в конец |
| `um_storage_delete_file(path)` | Удалить файл и его `.tmp/.new/.bak` |
| `um_storage_get_file_size(path)` | Размер файла в байтах |
| `um_storage_get_info(label, &total, &used)` | Занятость раздела |
| `um_storage_list_files(path)` | Вывести список файлов в лог |
| `um_storage_read_json_string(path)` | Прочитать JSON (с fallback на `.bak`) |
| `um_storage_write_json(path, json)` | Записать JSON-файл |
| `um_storage_format(label)` | Отформатировать раздел и смонтировать обратно |

`um_storage_shutdown(timeout_ms)` вызывается из shutdown-обработчика перед
`esp_restart()`. Ожидание ограничено
`CONFIG_UM_CFG_FS_SHUTDOWN_TIMEOUT_MS` (по умолчанию 1500 мс): если мьютекс
занят, unmount пропускается, а целостность обеспечивает boot check.

## JSON-конфиги {/* #json */}

```c
char *json = um_storage_read_json_string("/spiffs/consts.json");
if (json) {
    cJSON *root = cJSON_Parse(json);
    // ...
    cJSON_Delete(root);
    free(json); // обязательно
}

um_storage_write_json("/spiffs/my.json", "{\"enabled\":true}");
```

`um_storage_read_json_string()` заранее узнаёт размер файла и выделяет буфер.
Результат нужно освобождать через `free()`. Если основной файл повреждён,
функция вернёт содержимое `.bak` (и напишет warning в UART).

## Соглашения по файлам {/* #conventions */}

- Один модуль — один файл в `/spiffs`, имя в нижнем регистре.
- Конфиг читается при инициализации модуля и перезаписывается при изменении.
- Повреждённый JSON не должен ронять прошивку: модуль стартует с пустым или
  дефолтным набором и пишет warning в лог.
- Не храните в SPIFFS часто меняющиеся данные без нужды: ресурс flash ограничен,
  а запись блокирует вызывающую задачу.

## Ограничения {/* #limitations */}

- **Нет каталогов.** Пути плоские: `/spiffs/<file>`.
- **Нет атомарного rename.** SPIFFS не поддерживает переименование поверх
  существующего файла; используется последовательность `.tmp → .new → .bak`.
- **Объём ~184 КБ.** Журнал больше не занимает место; остальное делят конфиги.
- **`.bak` — одна предыдущая версия.** Версионирования нет.

---
title: um_store
sidebar_label: Кольцевой буфер
sidebar_position: 7
slug: /umni-uni/modules/um-store
description: "Модуль um_store: кольцевой буфер последних значений с метками времени для графиков и статистики."
---

Лёгкое хранилище временных рядов в ОЗУ. Каждое хранилище — кольцевой буфер на
20 значений с Unix-меткой времени. Используется NTC и 1-Wire для истории
температур, которую отдаёт `/api/state`.

Исходники: [`components/um_store`](https://github.com/umni-su/umni-uni/tree/main/components/um_store).

:::note[Имя файла README]

В репозитории прошивки файл называется `components/um_store/REDME.md` — это
опечатка, содержимое соответствует README.

:::

## Возможности {/* #features */}

- до 10 независимых хранилищ;
- до 20 значений в каждом;
- метка времени в миллисекундах;
- статистика min/max/avg без выделения памяти;
- JSON для ECharts и других графиков;
- хранение только в ОЗУ.

## API {/* #api */}

Заголовок: `include/um_store.h`.

| Функция | Описание |
| --- | --- |
| `um_store_t *um_store_create(const char *name)` | Создать или найти хранилище по имени |
| `um_store_t *um_store_find_store(const char *name)` | Найти существующее хранилище |
| `esp_err_t um_store_add_value(store, value)` | Добавить значение с текущим временем |
| `esp_err_t um_store_add_value_with_time(store, value, ts_ms)` | Добавить с явной меткой |
| `uint8_t um_store_get_all(store, entries, max)` | Все записи от старых к новым |
| `uint8_t um_store_get_last(store, entries, count)` | Последние N записей от новых к старым |
| `char *um_store_to_json(store)` | JSON для UI, освободить `free()` |
| `void um_store_stats(store, &min, &max, &avg)` | Статистика; любой указатель может быть `NULL` |
| `void um_store_clear(store)` | Очистить буфер |
| `esp_err_t um_store_save(store)` / `um_store_load(store)` | Заглушки, см. ограничения |

## Структуры {/* #structs */}

```c
typedef struct {
    uint64_t timestamp_ms; // Unix-время в миллисекундах
    float value;
} um_store_entry_t;

typedef struct {
    char name[32];
    um_store_entry_t entries[20];
    uint8_t head;
    uint8_t count;
    bool initialized;
} um_store_t;
```

## Пример {/* #example */}

```c
#include "um_store.h"

static um_store_t *s_temp;

void history_init(void)
{
    s_temp = um_store_create("temperature");
    if (!s_temp) {
        ESP_LOGE("history", "no free store slots");
    }
}

void history_add(float temperature)
{
    if (!s_temp) return;
    um_store_add_value(s_temp, temperature);

    float min, max, avg;
    um_store_stats(s_temp, &min, &max, &avg);
    ESP_LOGI("history", "min=%.1f max=%.1f avg=%.1f", min, max, avg);
}
```

## JSON {/* #json */}

```json
{
  "name": "ntc1",
  "timestamps": [1795358735579, 1795358795579],
  "values": [22.9, 23.1],
  "count": 2
}
```

При отсутствии данных `um_store_to_json()` возвращает
`{"error":"no data"}`. Буфер, полученный из функции, нужно освободить через
`free()`.

В `/api/state` история NTC и 1-Wire приходит вложенным объектом `history` рядом
с текущим значением. Формат описан в
[REST API](/docs/umni-uni/rest-api#state) и в разделе
[1-Wire](/docs/umni-uni/modules/um-onewire#history).

## Ограничения {/* #limitations */}

- **История не переживает перезагрузку.** `um_store_save()` и `um_store_load()`
  сейчас заглушки: `save` пишет в лог «not implemented» и возвращает `ESP_OK`,
  `load` ничего не читает. Данные живут только в ОЗУ.
- **Фиксированные лимиты.** 20 записей и 10 хранилищ заданы в заголовке, а не в
  Kconfig. Изменить их можно только пересборкой.
- **Имя до 31 символа.** Дубликат имени возвращает существующее хранилище, а не
  создаёт новое.
- **Нет потоковой синхронизации.** Чтение и запись не защищены мьютексом:
  добавляйте значения из одной задачи.
- **`um_store_stats()` на пустом буфере** оставляет выходные значения
  нулевыми — проверяйте `count`, если ноль может быть реальным показанием.

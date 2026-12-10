---
title: um_dashboard
sidebar_label: Дашборд
sidebar_position: 27
slug: /umni-uni/modules/um-dashboard
description: "Модуль um_dashboard: до 4 пользовательских страниц с карточками-виджетами поверх констант и OpenTherm, layout в dashboard.json."
---

Пользовательский дашборд: до 4 страниц, на каждой до 12 карточек-виджетов.
Карточка ссылается на источник — именованную константу или поле OpenTherm — и
показывает/меняет его значение.

Модуль хранит **только layout** в `/spiffs/dashboard.json`. Значения не
кэшируются и не пишутся в файл: они резолвятся на лету из `um_consts` и
`um_opentherm` при запросе состояния.

Исходники: [`components/um_dashboard`](https://github.com/umni-su/umni-uni/tree/main/components/um_dashboard).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_DASHBOARD=y
CONFIG_UM_CFG_DASHBOARD_PAGES_MAX=4
CONFIG_UM_CFG_DASHBOARD_CARDS_MAX=12
```

Включено в профилях `umni-c1`, `umni-c1-v2`, `umni-c1-mini`. При выключенной
фиче маршруты `/api/dashboard*` не регистрируются, а `dashboard` отсутствует
в `capabilities` из `/api/systeminfo`.

## Инициализация {/* #init */}

После `um_storage_init()` и `um_consts_init()`, до старта веб-сервера:

```c
um_consts_init();
#if UM_FEATURE_ENABLED(DASHBOARD)
    um_dashboard_init();
#endif
```

Если файла нет, дашборд стартует пустым.

## Формат layout {/* #layout */}

```json
{
  "version": 1,
  "pages": [
    {
      "id": 1,
      "title": "Котельная",
      "icon": "thermostat",
      "cards": [
        {
          "src": "const:CH_SETPOINT",
          "layout": "half",
          "widget": "auto",
          "icon": "water-thermometer"
        },
        {
          "src": "ot:boiler_temperature",
          "layout": "quarter",
          "widget": "stat",
          "icon": "thermometer"
        }
      ]
    }
  ]
}
```

| Поле | Правила |
| --- | --- |
| `id` | Назначает устройство, 1…255, уникален |
| `title` | До 47 байт UTF-8, обрезается по границе символа |
| `icon` | `[a-z0-9-]`, до 23 байт, без префикса `mdi-` |
| `src` | `const:<NAME>`, `ot:<field>` или `ot:panel` |
| `layout` | `full` 12/12, `two-thirds` 12/8, `three-quarters` 12/9, `half` 12/6, `third` 12/4, `quarter` 12/3, `half-xs` 6/6 (`cols`/`md`) |
| `widget` | `auto`, `slider`, `input`, `switch`, `stat`, `panel` |

Порядок карточек — порядок массива. Отдельного поля `order` нет.

`src` проверяется только синтаксически: удаление константы не ломает layout.
Карточка с несуществующим источником отдаётся в состоянии как `ok: false` и
оживает, если константу создадут снова.

## Значения {/* #state */}

`GET /api/dashboard/state` возвращает плоскую карту по `src` (одинаковые
источники на разных страницах дедуплицируются):

```json
{
  "version": 1,
  "ts": 123456789,
  "items": {
    "const:CH_SETPOINT": {
      "ok": true, "kind": "number", "value": 55,
      "min": 35, "max": 75, "step": 0.5, "unit": "°C", "ro": false
    },
    "const:NIGHT_MODE": {"ok": true, "kind": "bool", "value": true, "ro": false},
    "const:REMOVED": {"ok": false, "error": "not_found"},
    "ot:ch_sp": {"ok": true, "kind": "number", "value": 55, "min": 20, "max": 80, "step": 1, "ro": false},
    "ot:boiler_temperature": {"ok": true, "kind": "number", "value": 47.5, "ro": true},
    "ot:panel": {
      "ok": true, "kind": "group", "ro": false,
      "fields": {
        "ch_sp": {"value": 55, "min": 20, "max": 80, "step": 1, "ro": false},
        "dhw_sp": {"value": 50, "min": 35, "max": 60, "step": 1, "ro": false},
        "ch_en": {"value": true, "ro": false},
        "dhw_en": {"value": false, "ro": false},
        "boiler_temperature": {"value": 47.5, "unit": "°C", "ro": true},
        "flame_on": {"value": true, "ro": true},
        "dhw_present": {"value": true, "ro": true},
        "is_fault": {"value": false, "ro": true},
        "fault_code": {"value": 0, "ro": true},
        "reset_available": {"value": true, "ro": true},
        "reset_pending": {"value": false, "ro": true}
      }
    }
  }
}
```

`ro: true` — значение только для чтения. `ot:panel` — композитная карточка
котла: уставка CH, уставка DHW (скрывается при `dhw_present: false`), текущая
температура носителя и переключатели CH/DHW. При `is_fault: true` показывается
код ошибки и кнопка сброса (`POST /api/opentherm/reset`).

Метаданные (`min`, `max`, `step`, `unit`, `ro`) отдаются вместе со значением,
поэтому клиенту не нужен второй запрос к `/api/consts`.

Записываемые поля OpenTherm: `en`, `ch_en`, `ch2_en`, `dhw_en`, `otc_en`,
`ch_sp`, `dhw_sp`, `mod`, `hcr`. Остальные — только чтение (`ro: true`).

## Изменение значений {/* #set */}

```json
POST /api/dashboard/set
{
  "items": [
    {"src": "const:CH_SETPOINT", "value": 55},
    {"src": "ot:ch_en", "value": true}
  ]
}
```

До 8 элементов. Ответ — результат по каждому источнику:

```json
{
  "items": {
    "const:CH_SETPOINT": {"ok": true},
    "ot:ch_en": {"ok": false, "error": "not_ready"}
  }
}
```

Диапазоны и типы проверяют владельцы: `um_consts_set_value()` и сеттеры
`um_ot_set_*()`. Дашборд их не дублирует.

## CRUD страниц {/* #pages */}

| Метод | URI | Тело |
| --- | --- | --- |
| `GET` | `/api/dashboard` | — |
| `POST` | `/api/dashboard/pages` | Страница без `id`; ответ содержит выданный `id` |
| `PUT` | `/api/dashboard/pages/{id}` | Страница целиком |
| `DELETE` | `/api/dashboard/pages/{id}` | — |
| `PUT` | `/api/dashboard/order` | `{"ids": [2, 1, 3]}` |
| `POST` | `/api/dashboard/reset` | `{}` |

Страница сохраняется отдельным запросом (12 карточек ≈ 800 байт), потому что
`um_webserver` ограничивает тело POST/PUT 2048 байтами.

## Доступ {/* #access */}

Только локальный администратор (Bearer-токен или Admin-HMAC). Peer-устройствам
`/api/dashboard*` запрещены: `um_trust_enforce()` по умолчанию отклоняет
неизвестные peer-маршруты, отдельная запись в правах не нужна.

## Ограничения {/* #limits */}

- layout — ~1–3 КБ на 4 страницы; запись атомарная
  (`um_storage_write_json`: `.tmp → .new → rename`, с `.bak`);
- RAM: статические `s_pages`/`s_tx` — около 6 КБ bss;
- значения не кэшируются и не пишутся во flash;
- syslog для состояния не используется: это UDP-журнал, пакеты теряются, а при
  низком heap отправка пропускается;
- фоновых задач нет, `/api/dashboard/state` считается по запросу.

## Связанные страницы {/* #see-also */}

- [REST API: дашборд](/docs/umni-uni/rest-api#dashboard)
- [`um_consts`](/docs/umni-uni/modules/um-consts)
- [`um_opentherm`](/docs/umni-uni/modules/um-opentherm)

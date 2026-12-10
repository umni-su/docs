---
title: um_automations
sidebar_label: Автоматизации
sidebar_position: 25
slug: /umni-uni/modules/um-automations
description: "Модуль um_automations: правила if/then/else, датчики, константы, peer-устройства и REST."
---

Правила автоматизации: условие `if` и действия `then` / `else`. Правила
хранятся в `/spiffs/automations.json`, выполняются по событиям датчиков и
управляют выходами, открытыми коллекторами и OpenTherm — локально или на
доверенном устройстве.

Исходники: [`components/um_automations`](https://github.com/umni-su/umni-uni/tree/main/components/um_automations).

## Включение {/* #enable */}

```ini
CONFIG_UM_FEATURE_AUTOMATIONS=y
```

Функция включена в базовом `sdkconfig.defaults.esp32`. Инициализация — после
`um_storage_init()`, `um_events_init()`, `um_capabilities_init()` и
`um_trust_init()`:

```c
um_consts_init();
ESP_ERROR_CHECK(um_automations_init());
// ... выходы и OpenTherm ...
um_automations_apply_initial();
```

## Формат правила {/* #rule */}

```json
{
  "id": 1,
  "active": true,
  "if": {
    "type": "any",
    "rules": [
      {
        "capability": "onewire",
        "subtype": "8F00000054683728",
        "op": "<",
        "value": 24,
        "hysteresis": 0.5
      }
    ]
  },
  "then": [{ "capability": "out1", "action": 1 }],
  "else": [{ "capability": "out1", "action": 0 }]
}
```

| Поле | Обязательно | Описание |
| --- | --- | --- |
| `id` | нет | Присваивается при создании |
| `active` | нет | `true` по умолчанию; `false` — правило не обрабатывается |
| `if` | да | Условие |
| `then`, `else` | да | Действия при истинном и ложном условии |

`type` в `if` — `"any"` (ИЛИ) или `"all"` (И). `rules` содержит от 1 до 4
условий.

## Условия {/* #conditions */}

| Поле | Обязательно | Описание |
| --- | --- | --- |
| `capability` | да | `onewire`, `ntc1`, `ntc2`, `ai1`, `ai2`, `inp1..inp6`, `out1..out8`, `oc1`, `oc2`, `opentherm` |
| `op` | нет | `>`, `<`, `>=`, `<=`, `==`; по умолчанию `==` |
| `value` | да | Число или имя локальной константы |
| `hysteresis` | нет | Гистерезис, по умолчанию 0 |
| `min`, `max` | нет | Границы правдоподобного значения |
| `subtype` | нет* | Serial 1-Wire; для OpenTherm обязателен `ch`/`dhw` |
| `peer` | нет | ID доверенного устройства; пусто — локальный датчик |

`*` Условие `opentherm` без `subtype` отклоняется: иначе отопление и ГВС
перезаписывали бы один терм.

`capability: null` и `value: null` делают условие невалидным — правило
пропускается целиком. Для OpenTherm значение `1` означает «разрешено», `0` —
«запрещено»; это уставка включения, а не фактическая работа котла.

```json
{ "const": "UM_PUMP_STATE", "op": "==", "value": 1 }
```

Условие может опираться только на константу, без датчика. `const` несовместим
с `capability` и `peer`.

## Действия {/* #actions */}

| Поле | Обязательно | Описание |
| --- | --- | --- |
| `capability` | да | `out1..out8`, `oc1`, `oc2`, `opentherm` |
| `action` | да | `0` — выключить, `1` — включить |
| `subtype` | нет | `ch`/`dhw` для OpenTherm |
| `peer` | нет | ID доверенного устройства |

```json
"then": [
  { "capability": "out1", "action": 1 },
  { "capability": "out3", "action": 1, "peer": "umni-4803a0" },
  { "capability": "opentherm", "subtype": "ch", "action": 1, "peer": "umni-4803a0" }
]
```

Действия с `peer` выполняются через `um_trust`:

| capability | Вызов у peer |
| --- | --- |
| `out1..8` | `POST /api/switch` (`mode=outputs`) |
| `oc1..2` | `POST /api/switch` (`mode=opencollectors`) |
| `opentherm` + `ch`/`dhw` | `POST /api/settings`, секция `opentherm` |

## Константы {/* #consts */}

В `value` можно указать имя локальной константы — порог берётся из
`/spiffs/consts.json` в момент вычисления:

```json
{
  "capability": "onewire",
  "subtype": "8F00000054683728",
  "op": "<",
  "value": "UM_TEMP_COMFORT",
  "hysteresis": 0.3
}
```

Смена константы через `PUT /api/consts/...` или действием `const` в cron сразу
пересчитывает правило. Неизвестное имя при создании правила отклоняется (`400`).
Если константа удалена, условие считается невалидным (`false`).

## Поведение {/* #behavior */}

- После старта, пересохранения или активации первое достоверное событие сразу
  применяет текущий результат (`then` или `else`), даже если он не изменился.
  Это нужно, чтобы после OTA тёплый дом выключил котёл, не дожидаясь нового
  пересечения порога.
- Дальше действия выполняются **только при изменении** результата условия.
- Если действие не удалось (устройство не инициализировано, guard, переполнена
  очередь peer), правило остаётся «невычисленным» и повторяет попытку на
  следующем событии.
- Локальные периодические датчики (`onewire`, `ntc1`, `ntc2`, `ai1`, `ai2`)
  имеют watchdog 3 минуты. Если событий нет, условие становится `false`, и
  выполняется `else`.
- Значение вне `min`/`max` **игнорируется**, а не трактуется как истина или
  ложь. Остаётся последнее достоверное значение.
- Peer-датчики приходят по UDP (`um_peer_events`), а не опрашиваются через
  REST. Если от peer нет событий дольше 90 с, его условия становятся `false`
  и публикуется `UMNI_EVENT_PEER_UNAVAILABLE`.
- Неактивные правила не обновляют состояния, не участвуют в пересчёте и не
  передаются в peer/watchdog.

## REST {/* #rest */}

| Метод | URI | Описание |
| --- | --- | --- |
| GET | `/api/automations` | Все правила |
| POST | `/api/automations` | Создать |
| PUT | `/api/automations/{id}` | Изменить |
| POST | `/api/automations/{id}/active` | Включить/выключить без перезагрузки |
| DELETE | `/api/automations/{id}` | Удалить |

```bash
curl -X POST http://<IP>/api/automations/2/active \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"active":false}'
```

Формат ответов — в [REST API](/docs/umni-uni/rest-api#automations).

## Централизованное управление {/* #central */}

Если устройство добавлено в «Умный Сервер», локальные автоматизации
отключаются флагом NVS `autdis`:

- `0` или ключа нет — правила работают;
- `1` — правила загружаются только для REST/UI, подписки и задачи
  `auto_act`/`auto_wd` не создаются (экономия ~7 КБ стеков).

```bash
curl -X PUT http://<IP>/api/settings \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"setting":"automations","values":{"en":false}}'
```

Ответ содержит `reboot_required: true`; для применения нужна перезагрузка.
Текущее состояние — `automations_enabled` в `GET /api/systeminfo`. Peer не
может менять этот флаг.

## Ограничения и память {/* #limits */}

| Константа | Значение |
| --- | --- |
| `UM_AUTOMATIONS_MAX_RULES` | 20 |
| `UM_AUTOMATIONS_MAX_ACTIONS` | 5 на `then` / `else` |
| `UM_AUTOMATIONS_MAX_TERMS` | 4 на `if` |
| `UM_AUTOMATIONS_MAX_PEERS` | 8 |

- **Старый формат не поддерживается.** `if` без `type`/`rules` и `if.any`/
  `if.all` пропускаются с warning; через REST вернут `Invalid arguments`.
- **Только два уровня.** Вложенных условий нет.
- **Нет действий с RF433.** Поддержка появится отдельно.
- **Peer-действия зависят от сети.** Они ждут `ETH_CONNECTED`/`WIFI_CONNECTED`
  и прав, выданных на целевом устройстве.
- **Состояния в статических массивах.** Аллокаций в рантайме нет; лимиты выше
  жёсткие.

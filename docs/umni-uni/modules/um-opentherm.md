---
title: um_opentherm
sidebar_label: OpenTherm
sidebar_position: 2
slug: /umni-uni/modules/um-opentherm
description: "Модуль um_opentherm: управление котлом по OpenTherm/Plus, состояние, уставки, API и ограничения."
---

Высокоуровневый компонент управления котлом по протоколу **OpenTherm/Plus**.
ESP32 выступает **мастером**, котёл — **слейвом**.

Компонент:

- инициализирует OpenTherm-адаптер на двух GPIO;
- читает температуры, модуляцию, давление, расход и ошибки;
- передаёт уставки CH/DHW и разрешения на нагрев;
- определяет, какие Data-ID поддерживает конкретный котёл;
- публикует события для автоматизаций и cron;
- отдаёт состояние через `POST /api/state` с capability `opentherm`.

Исходники: [`components/um_opentherm`](https://github.com/umni-su/umni-uni/tree/main/components/um_opentherm).

## Включение и настройка {/* #enable */}

В профиле устройства:

```ini
CONFIG_UM_FEATURE_OPENTHERM=y
```

Kconfig-параметры:

| Параметр | По умолчанию | Назначение |
| --- | --- | --- |
| `CONFIG_UM_CFG_OT_IN_GPIO` | `26` | GPIO входа OpenTherm |
| `CONFIG_UM_CFG_OT_OUT_GPIO` | `25` | GPIO выхода OpenTherm |
| `CONFIG_UM_CFG_OT_MIN_GAP_MS` | `1000` | Минимальная пауза между командами CH/DHW, мс |

`CONFIG_UM_CFG_OT_MIN_GAP_MS = 0` отключает защиту от частого переключения.
Сама защита реализована в `um_ot_set_ch_en()` и `um_ot_set_dhw_en()` через
`um_switch_guard`.

При выключенном `CONFIG_UM_FEATURE_OPENTHERM` исходники компилируются, но
содержимое обёрнуто в `#if UM_FEATURE_ENABLED(OPENTHERM)`. Публичные функции не
определены — вызывающий код обязан сам использовать этот guard.

## Инициализация {/* #init */}

```c
#include "um_opentherm.h"

void app_main(void)
{
    um_capabilities_init();
    um_events_init();
    um_nvs_init();

    um_ot_init();
    um_ot_set_active(true);

    um_ot_set_ch_setpoint(60);
    um_ot_set_dhw_setpoint(50);
}
```

`um_ot_init()`:

1. Подписывается на `UMNI_EVENT_ANY` (обрабатывает `CH_ON` / `CH_OFF`).
2. Вызывает `esp_ot_init()` в режиме мастера (`is_slave = false`).
3. Читает начальные значения из NVS.
4. Заполняет `ot_data`.
5. Публикует стартовые состояния `ch` / `dhw`.
6. Создаёт задачу `um_opentherm_control_task_handler`.

:::note[Двойной `esp_ot_init()`]

В текущей реализации `esp_ot_init()` вызывается ещё раз внутри задачи
управления. Это историческая особенность; при рефакторинге двойной вызов лучше
убрать.

:::

### Режим «OT выключен» {/* #disabled */}

Если `otEnabled == false`, задача не управляет котлом: цикл уходит в
`vTaskDelay(4000)` и **не выходит на шину**.

По спецификации OpenTherm v2.2 (§3.5) отсутствие валидных кадров мастера в
течение 5–15 секунд может быть воспринято котлом как замыкание термостата и
привести к запросу тепла. Выключайте OT осознанно — только если управление
котлом действительно передаётся ему самому или внешнему термостату.

## Цикл управления {/* #loop */}

Упрощённо:

```text
прочитать состояние из NVS
инициализировать esp_ot
цикл:
    если otEnabled == false:
        пауза 4 с
        continue

    отправить master status (ID 0)
    если котёл ответил:
        прочитать конфигурацию (bounds, capacity)
        если поддержка ещё не определена:
            не чаще раза в 30 с запустить detection
        отправить уставку CH (ID 1)
        отправить уставку DHW (ID 56)
        прочитать один сенсор (по кругу)
    пауза 1 с
```

Особенности текущей реализации:

- `um_ot_read_configuration()` вызывается каждый цикл, хотя
  `OT_CONFIG_READ_INTERVAL_MS` предусматривает раз в час.
- `OT_SENSOR_READ_INTERVAL_MS` (60 секунд) пока не используется.
- Уставки CH/DHW отправляются каждый цикл, а не только при изменении.
- `ot_data.ready` фактически означает «OT включён» (`otEnabled`), а не
  «котёл готов». Для проверки связи используйте `ot_data.adapter_success`.

## Протокол: минимум {/* #protocol */}

- Обмен идёт 32-битными кадрами: старт-бит, 32 бита данных, стоп-бит.
- В кадре: parity, 3 бита типа сообщения, 8 бит Data-ID, 16 бит Data-Value.
- Типы мастера: `READ-DATA`, `WRITE-DATA`, `INVALID-DATA`.
- Ответы слейва: `READ-ACK`, `WRITE-ACK`, `DATA-INVALID`, `UNKNOWN-DATAID`.

Тайминги (OpenTherm v2.2, §4.3.1):

- слейв отвечает через 20–800 мс;
- мастер ждёт не менее 100 мс между обменами;
- мастер обязан выходить на шину не реже одного раза в 1 секунду
  (допуск +15 %, максимум ~1,15 с).

Поэтому `um_ot_send_master_status()` — обязательный регулярный обмен, а не
«просто keep-alive». Убирать его из цикла нельзя.

Так как одна транзакция занимает ~190–270 мс (34 бита по 1 мс + ответ 20–100 мс
+ 100 мс паузы после ответа), длинные чтения (паспорт котла — 3 обмена,
конфигурация — до 9, detection — до 10) раньше шли без ID 0 и давали разрывы
2–5 секунд: котёл фиксировал потерю связи. Поэтому между запросами этих
процедур вызывается `ot_keepalive()`, который отправляет ID 0, если с прошлого
статуса прошло больше `OT_KEEPALIVE_INTERVAL_MS` (500 мс), а основной цикл
крутится с `OT_MAIN_LOOP_DELAY_MS` (500 мс) вместо 1 с.

### ID 0 — статус мастера и слейва {/* #id0 */}

```text
READ-DATA (id=0, MasterStatus, 00)
READ-ACK  (id=0, MasterStatus, SlaveStatus)
```

`WRITE-DATA` для ID 0 использовать нельзя (§5.3.1).

`MasterStatus`:

| Бит | Значение |
| --- | --- |
| 0 | CH enable |
| 1 | DHW enable |
| 2 | Cooling enable |
| 3 | OTC active |
| 4 | CH2 enable |
| 5…7 | reserved |

`SlaveStatus`:

| Бит | Значение |
| --- | --- |
| 0 | Fault indication |
| 1 | CH active |
| 2 | DHW active |
| 3 | Flame on |
| 4 | Cooling active |
| 5 | CH2 active |
| 6 | Diagnostic indication |
| 7 | reserved |

Бит CH enable имеет приоритет над уставкой CH: при `CH enable = 0` котёл не
должен греть, даже если Control Setpoint больше нуля.

## Data-ID {/* #data-ids */}

Обязательные по v2.2 §5.2:

| ID | Назначение | Обязательность |
| --- | --- | --- |
| 0 | Master/slave status | Обязателен |
| 1 | Control setpoint (CH) | Обязателен |
| 3 | Slave configuration | Обязателен минимум при старте |
| 14 | Max relative modulation setting | Не обязателен |
| 17 | Relative modulation level | Не обязателен |
| 25 | Boiler water temperature | Не обязателен |

Остальные ID слейв может отвергать через `UNKNOWN-DATAID`.

Компонент использует:

| ID | Назначение | Направление |
| --- | --- | --- |
| 0 | Статус мастера/слейва | R |
| 1 | Control setpoint CH | W |
| 3 | Конфигурация слейва | R |
| 4 | Remote request (сброс ошибки) | W |
| 5 | ASF fault flags + OEM fault code | R |
| 14 | Максимальная относительная модуляция | W (проверяется READ) |
| 17 | Текущая относительная модуляция | R |
| 18 | Давление в CH | R |
| 19 | Расход DHW | R |
| 25 | Температура подачи котла | R |
| 26 | Температура DHW | R |
| 27 | Уличная температура | R |
| 28 | Температура обратки | R |
| 31 | Температура подачи CH2 | R |
| 48 | Границы уставки DHW | R |
| 49 | Границы максимальной уставки CH | R |
| 50 | Границы OTC heat curve | R |
| 56 | Уставка DHW | R/W |
| 57 | Максимальная уставка CH | R/W |
| 58 | OTC heat curve ratio | R/W |
| 115 | OEM diagnostic/service code | R |
| 124/125 | Версия OpenTherm мастера/слейва | W/R |
| 127 | Версия продукта слейва | R |

:::note[ID 50 и 58]

В v2.2 они ещё помечены как reserved; в v2.3+ это OTC heat curve bounds/ratio.
Поддержка «кривой нагрева» зависит от версии протокола котла.

:::

## Detection поддерживаемых свойств {/* #detection */}

`um_ot_detect_supported_features()` отправляет READ-запросы и заполняет
`ot_data.supported`:

- `modulation` — ID 17;
- `modulation_write` — READ ID 14;
- `heat_curve` / `heat_curve_write` — ID 58 / bounds ID 50;
- `dhw_setpoint` — READ ID 56;
- `outside_temp` — ID 27;
- `return_temp` — ID 28;
- `pressure` — ID 18;
- `flow_rate` — ID 19.

Detection запускается только после успешного обмена с котлом. Если котёл не
ответил, функция возвращает `ESP_ERR_TIMEOUT`, ранее найденные флаги не
сбрасываются, а попытка повторяется не чаще раза в 30 секунд.

Ограничение: READ-проверка write-only ID (например, 14) может дать
`UNKNOWN-DATAID`, даже если котёл принимает запись.

## Модель данных {/* #data-model */}

### `um_ot_supported_t` {/* #supported */}

| Поле | Что означает |
| --- | --- |
| `modulation` | Котёл отдаёт текущую модуляцию |
| `modulation_write` | Можно задавать максимальную модуляцию |
| `heat_curve` | Котёл отдаёт кривую нагрева |
| `heat_curve_write` | Можно задавать кривую нагрева |
| `dhw_setpoint` | Поддерживается уставка DHW |
| `ch_setpoint` | Поддерживается уставка CH |
| `outside_temp` | Есть датчик уличной температуры |
| `return_temp` | Есть датчик обратки |
| `pressure` | Есть датчик давления |
| `flow_rate` | Есть расходомер DHW |

`ch_setpoint` считается поддержанным при наличии связи с котлом (ID 1
обязателен), `dhw_setpoint` — при наличии контура ГВС и успешной READ-проверке
ID 56.

### `um_ot_data_t` {/* #data */}

| Группа | Поля |
| --- | --- |
| Состояние | `adapter_success`, `ready`, `status` |
| Управление из NVS | `ch_en`, `ch_sp`, `ch2_en`, `dhw_en`, `dhw_sp`, `otc_en`, `hcr`, `mod` |
| Обратная связь котла | `central_heating_active`, `hot_water_active`, `flame_on`, `is_fault`, `fault_code` |
| Температуры | `boiler_temperature`, `return_temperature`, `dhw_temperature`, `outside_temperature` |
| Прочее | `modulation`, `pressure`, `flow_rate`, `flow_rate_ch2`, `dhw_setpoint`, `heat_curve_ratio` |
| Конфигурация | `slave_product_version`, `slave_ot_version`, `slave_config` |
| Диапазоны | `dhw_min_max`, `ch_min_max`, `curve_bounds` |
| Ошибки | `asf_flags`, `diagnostic`, `fault_code`, `reset_pending`, `reset_result` |
| Поддержка | `supported` |

`um_ot_get_data()` возвращает структуру **по значению**. Задача OT может
обновлять `ot_data` параллельно с чтением из другой задачи — снимка структуры
нет.

## Публичный API {/* #api */}

Заголовок: `include/um_opentherm.h`.

### Инициализация и состояние {/* #api-state */}

| Функция | Описание |
| --- | --- |
| `void um_ot_init(void)` | Запуск компонента и задачи управления |
| `bool um_ot_is_initialized(void)` | `true`, если NVS загружен и задача создана |
| `um_ot_data_t um_ot_get_data(void)` | Копия текущего `ot_data` |
| `void um_ot_set_active(bool state)` | Включить/выключить управление котлом, сохранить в NVS |
| `void um_ot_update_state_from_nvs(void)` | Перечитать уставки и флаги из NVS |

### Управление котлом {/* #api-control */}

| Функция | Описание |
| --- | --- |
| `esp_err_t um_ot_set_boiler_status(...)` | Задать все флаги master status сразу |
| `esp_err_t um_ot_set_ch_en(bool state)` | Разрешить/запретить CH (с защитой `OT_MIN_GAP_MS`) |
| `esp_err_t um_ot_set_dhw_en(bool state)` | Разрешить/запретить DHW (с защитой `OT_MIN_GAP_MS`) |
| `void um_ot_set_ch2(bool state)` | Включить/выключить CH2, если `ch2_present` |
| `void um_ot_set_otc_en(bool state)` | Включить/выключить OTC |
| `void um_ot_set_ch_setpoint(uint8_t temp)` | Уставка CH, °C (0…100) |
| `void um_ot_set_dhw_setpoint(uint8_t temp)` | Уставка DHW, °C (0…100) |
| `void um_ot_set_modulation_level(int level)` | Максимальная модуляция, % (0…100) |
| `void um_ot_set_heat_curve_ratio(int ratio)` | Коэффициент кривой нагрева (0…100) |
| `esp_err_t um_ot_reset_error(void)` | Поставить сброс ошибки котла в очередь |
| `void um_ot_update_state(bool ch, int dhw_sp, int ch_sp)` | Обновить уставки из внешнего события |

`um_ot_set_boiler_status()` только меняет глобальные флаги; фактическая
отправка ID 0 произойдёт в следующем цикле задачи.

`um_ot_set_ch_setpoint()` дополнительно сразу вызывает
`um_ot_send_master_status()`.

`um_ot_set_heat_curve_ratio()` при `supported.heat_curve_write == true`
сохраняет значение в NVS/`ot_data`, но **не отправляет запись в котёл** — в
используемой версии `esp_ot` нет setter для ID 58.

`um_ot_reset_error()` не обращается к шине из HTTP-задачи: функция ставит флаг,
а команду `ot_reset()` (ID 4) отправляет задача OT после очередного успешного
обмена. Повторный сброс — не чаще раза в 10 секунд (`OT_RESET_COOLDOWN_MS`).

### Диагностика {/* #api-diagnostics */}

| Функция | Описание |
| --- | --- |
| `char *um_ot_get_status_json(void)` | JSON состояния; вызывающий обязан `free()` |
| `const char *um_ot_reset_result_str(int result)` | Строковое имя результата сброса |
| `esp_err_t um_ot_detect_supported_features(void)` | Определить поддерживаемые ID; `ESP_ERR_TIMEOUT`, если котёл не ответил |
| `void um_opentherm_control_task_handler(void *pv)` | Задача управления, создаётся автоматически |

Детали ошибки (ID 5 и ID 115) читаются только при `is_fault == true` и не чаще
раза в 5 секунд (`OT_FAULT_READ_INTERVAL_MS`). Бит `is_fault` берётся из ID 0,
а флаги — из ID 5, поэтому возможны два случая:

- ответ на ID 5 невалиден (котёл не реализовал ID или кадр битый) — состояние
  `is_fault` не меняется, а в лог ничего не пишется (кроме `force` при сбросе);
- ответ валиден, но код и все флаги нулевые — это ложное срабатывание, как и до
  ревизии d7fe120: `is_fault` сбрасывается, в журнал пишется `W` «Fault
  false-positive (ASF flags are zero), ignored» не чаще раза в 5 минут
  (`OT_FAULT_LOG_INTERVAL_MS`).

Настоящая ошибка логируется один раз на переход (`E`, поля сокращены до
`svc/rst/lwp/gas/air/ovt`, чтобы строка влезала в 96 символов RAM-журнала), а
при её исчезновении — `I` «Fault cleared». `diag_code` (ID 115) читается только
если в ID 5 есть хотя бы один флаг.

Ответ любого обмена проверяется по Data-ID: ID 0 принимается как статус только
при `data-id == 0`, иначе «опоздавший» кадр другого запроса давал ложный fault.

## JSON состояния {/* #json */}

`POST /api/state` с `{"capability":"opentherm"}` возвращает:

```json
{
  "success": true,
  "data": {
    "state": {
      "en": true,
      "ready": true,
      "adapter_success": true,
      "status_code": 0,
      "ch_en": true,
      "ch_sp": 60,
      "dhw_en": true,
      "dhw_sp": 50,
      "otc_en": false,
      "cool_en": false,
      "ch2_en": false,
      "mod": 99,
      "hcr": 0,
      "ch_active": true,
      "dhw_active": false,
      "flame_on": true,
      "is_fault": false,
      "diagnostic": false,
      "reset_available": false,
      "reset_pending": false,
      "reset_result": "none",
      "boiler_temperature": 51.0,
      "return_temperature": 42.0,
      "dhw_temperature": 48.0,
      "outside_temperature": 5.0,
      "modulation": 42.5,
      "pressure": 1.8,
      "flow_rate": 0.0,
      "flow_rate_ch2": 0.0,
      "fault_code": 0,
      "boiler_config": {
        "control_type": "MODULATING",
        "dhw_present": true,
        "dhw_config": "STORAGE_TANK",
        "ch2_present": false,
        "cooling_supported": false,
        "pump_control_allowed": true,
        "slave_ot_version": 3.0,
        "slave_product_version": 41736
      },
      "bounds": {
        "ch": {"min": 35, "max": 80},
        "dhw": {"min": 40, "max": 60},
        "hcr": {"min": 0, "max": 0}
      },
      "supported_features": {
        "modulation_read": true,
        "modulation_write": true,
        "heat_curve_read": false,
        "heat_curve_write": false,
        "outside_temperature": true,
        "return_temperature": true,
        "pressure": true,
        "flow_rate": false,
        "dhw_present": true,
        "modulating": true,
        "ch_setpoint": true,
        "dhw_setpoint": true,
        "boiler_temperature": true,
        "dhw_temperature": true,
        "flame": true,
        "fault": true,
        "ch2_present": false,
        "cooling_supported": false,
        "pump_control_allowed": true
      },
      "properties": {
        "ch_sp": {
          "supported": true,
          "read": true,
          "write": true,
          "value": 60,
          "min": 35,
          "max": 80,
          "unit": "C"
        }
      }
    }
  }
}
```

Объект `faults` присутствует только при `is_fault == true`. Его поля приходят
из ID 5 (категории и OEM fault code) и ID 115 (OEM diagnostic code); чтение
выполняется в задаче OT с интервалом 5 с.

`reset_available` — можно ли сейчас сбросить ошибку. `reset_pending` — команда
принята, но ещё не выполнена. `reset_result` — `none`, `ok`, `no_fault`,
`remote_reset_disabled` или `failed`.

`can_reset` в блоке `faults` — это бит ID 5 «remote reset enabled», то есть
разрешение котла на удалённый сброс, а не признак активной ошибки.

`supported_features` — плоская карта булевых флагов для обратной
совместимости. `properties` — расширенное представление для UI: `supported`,
`read`, `write`, `value`, `min`, `max`, `unit`.

## REST-примеры {/* #rest */}

### Состояние {/* #rest-state */}

```bash
curl -s -X POST http://<IP>/api/state \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"capability":"opentherm"}'
```

### Уставки {/* #rest-settings */}

```bash
curl -s -X POST http://<IP>/api/settings \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"setting":"opentherm","values":{"en":true,"ch_en":true,"ch_sp":60,"dhw_en":true,"dhw_sp":50,"mod":80}}'
```

Можно передавать не все поля: обработчик меняет только те, что пришли.

### Сброс ошибки {/* #rest-reset */}

Только для локального клиента; peer-доступ запрещён.

```bash
curl -s -X POST http://<IP>/api/opentherm/reset \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{}'
```

Ответ:

```json
{
  "success": true,
  "data": {
    "reset_sent": true,
    "pending": false,
    "reason": "ok"
  }
}
```

`reason`: `ok`, `no_fault`, `remote_reset_disabled`, `failed`. Если ошибки нет
или сброс недоступен, HTTP-ответ всё равно `200`, а результат нужно смотреть в
`reset_sent` / `reason`. Причина `failed` означает, что котёл не подтвердил
запись или не ответил.

Если активной ошибки нет, котёл не подключён, сброс уже выполняется или не
прошёл cooldown, endpoint возвращает `success: false` с
`error: "Invalid state"`.

## NVS {/* #nvs */}

| Ключ | Значение | По умолчанию |
| --- | --- | --- |
| `oten` | OT включён | `0` |
| `otch` | CH разрешён | `1` |
| `otch2` | CH2 разрешён | `0` |
| `ottbsp` | Уставка CH, °C | `45` |
| `otdhwsp` | Уставка DHW, °C | `60` |
| `otdhw` | DHW разрешён | `1` |
| `otcol` | Cooling разрешён | `0` |
| `otmod` | Максимальная модуляция, % | `99` |
| `ototc` | OTC включён | `0` |
| `othcr` | Кривая нагрева | `0` |

`um_ot_set_active()` и большинство setter-ов сразу пишут значение в NVS.

## Ограничения {/* #limitations */}

- **Detection выполняется в рабочем цикле.** После первого успешного обмена;
  при ошибке повторяется не чаще раза в 30 с.
- **READ-проверка write-only ID.** ID 14 может вернуть `UNKNOWN-DATAID`, даже
  если запись поддерживается.
- **ID 50/58 зависят от версии протокола.** В v2.2 это reserved, в v2.3+ —
  OTC heat curve. На старых котлах `heat_curve_*` всегда `false`.
- **Нет записи heat curve в котёл.** `um_ot_set_heat_curve_ratio()` только
  сохраняет значение локально.
- **Уставки отправляются каждый цикл**, а не по изменению.
- **`ot_data.ready` — это `otEnabled`**, а не готовность котла. Для связи
  используйте `adapter_success`.
- **Нет снимка `ot_data`.** `um_ot_get_status_json()` читает структуру,
  которую параллельно обновляет задача OT.
- **`status_code` всегда 0.** Поле `ot_data.status` нигде не обновляется.
- **Детали ошибки зависят от котла.** ID 5/115 не обязательны; если котёл их не
  поддерживает, категории и OEM-коды останутся нулевыми, а `is_fault` всё равно
  будет достоверным (ID 0).
- **Первые ~5 секунд после появления ошибки** блок `faults` может содержать
  нули, пока задача OT не прочитает ID 5/115.
- **Сброс ошибки — только локально.** Peer-доступ к `/api/opentherm/reset`
  запрещён.
- **Есть неиспользуемые функции:** `um_ot_read_sensors()`,
  `um_ot_read_one_sensor()`, `um_ot_send_ch_setpoint()`,
  `um_ot_send_dhw_setpoint()`.
- **`um_ot.c` / `um_otrm_*`** — legacy-слой, в текущей логике не используется.
  Не добавляйте новый код на `um_otrm_*` без необходимости.

## Проверка на устройстве {/* #check */}

```bash
curl -s -X POST http://<IP>/api/state \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"capability":"opentherm"}'
```

В логе проверьте:

- `OpenTherm initialized`;
- `Communication with boiler established`;
- `=== Detecting boiler supported features ===`;
- отсутствие `Failed to send master status`.

Если котёл не отвечает:

- проверьте питание и полярность адаптера;
- проверьте `CONFIG_UM_CFG_OT_IN_GPIO` / `CONFIG_UM_CFG_OT_OUT_GPIO`;
- убедитесь, что `oten = 1` в NVS;
- помните, что при `otEnabled = false` обмен с котлом намеренно не ведётся.

Полная версия — в
[`components/um_opentherm/README.md`](https://github.com/umni-su/umni-uni/blob/main/components/um_opentherm/README.md).

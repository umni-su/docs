---
title: Известные проблемы
sidebar_label: Известные проблемы
sidebar_position: 8
description: "Проверенные проблемы UMNI Uni и способы их обойти."
---

Таблица собрана по `AGENTS.md`, `README.md` и фактическим `configs/`. Статусы
профилей и версии могут меняться — перед публикацией проверяйте сборкой.

| Проблема | Причина и решение |
| --- | --- |
| После `idf.py -D UMNI_DEVICE=... build` профиль не меняется | `sdkconfig` уже существует, defaults не применяются. Используйте `set-target` или удалите `sdkconfig` |
| `umni-ot` не собирается | Пустой профиль: `um_dio.c`/`um_dio.h` требуют `CONFIG_UM_CFG_INPn_INDEX`/`OUTn_INDEX`, которых нет при выключенных входах/выходах |
| `umni-skud` не собирается | Нет `configs/sdkconfig.defaults.umni-skud`, CMake падает на `SDKCONFIG_DEFAULTS ... does not exist` |
| На Linux/macOS/CI «пропадает» компонент | В пяти компонентах файл называется `CmakeLists.txt` (строчная `m`): `um_alarm`, `um_automations`, `um_ethernet`, `um_opencollectors`, `um_opentherm`. На Windows работает, на регистрозависимой ФС — нет |
| Образ не влезает в OTA-слот | Проверьте `idf.py size`, уберите зависимости или соберите production. OTA-слот — 1,875 МБ |
| `dependencies.lock` изменился после сборки в новом каталоге | Манифесты используют `version: "*"`, component manager подтянул новые версии. Проверяйте diff и коммитьте осознанно |
| `CONFIG_UM_CFG_AI*_ADC_CHANNEL` не меняется | Это вычисляемый `int` от `choice`. Меняйте choice-символ, например `CONFIG_UM_CFG_AI1_ADC_CHANNEL_7=y` |
| `.vscode/settings.json` указывает на ESP-IDF 5.5.2 | Локальный файл, не источник истины. Проект требует 6.0+ |
| Coredump не создаётся | В действующей `partitions.csv` нет раздела `coredump`, а `CONFIG_ESP_COREDUMP_ENABLE_TO_FLASH` выключен. Нужна `partitions-coredump.csv` и перепрошивка с `erase-flash` |

## Если документация расходится с кодом {/* #docs-vs-code */}

Проверяйте в таком порядке:

1. `configs/sdkconfig.defaults.<устройство>` — состав функций и пины.
2. `sdkconfig.defaults`, `sdkconfig.defaults.esp32` — общие настройки.
3. `main/Kconfig.projbuild` — описания опций и значения по умолчанию.
4. `partitions.csv` — разметка flash.
5. `AGENTS.md` и README компонентов — известные проблемы и ограничения.

README может отставать: например, в нём ещё встречается старая таблица разделов
с coredump и OTA-слотами по 1,5 МБ. Для текущей сборки верна `partitions.csv`.

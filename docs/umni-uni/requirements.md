---
title: Требования
sidebar_label: Требования
sidebar_position: 2
description: "Что нужно для сборки прошивки UMNI Uni: ESP-IDF 6.0+, ESP32, 4 МБ flash и USB-UART."
---

## Железо {/* #hardware */}

| Компонент | Требование |
| --- | --- |
| Чип | Классический ESP32 (Xtensa), 4 МБ flash |
| Порт | USB-UART: CP210x, CH340 или аналогичный |
| Кабель | USB с передачей данных, не только питание |

Прошивка рассчитана на ESP32 classic. Для другого чипа нужно пересматривать
распиновку и настройки ADC.

## Программное обеспечение {/* #software */}

| Компонент | Требование |
| --- | --- |
| ESP-IDF | **6.0 или новее**, проверено на 6.1.1 |
| Python | идёт в составе ESP-IDF (venv), отдельно ставить не нужно |
| Git | для клонирования и version info |
| Драйвер USB-UART | CP210x или CH340, если плата не определяется |

Компоненты `um_automations` и `um_network` требуют ESP-IDF `>= 6.0`. С ESP-IDF
5.5.x сборка завершится ошибкой component manager.

## Активация ESP-IDF {/* #activate */}

Все команды `idf.py` выполняются в окружении ESP-IDF. Без него будет
`idf.py: command not found` или ошибка про Python venv.

### Windows: ESP-IDF Installation Manager {/* #windows-eim */}

После установки EIM активируйте профиль в новом окне PowerShell. Точный путь
зависит от версии и каталога установки:

```powershell
powershell -ExecutionPolicy Bypass -NoExit -Command "& '<TOOLS_DIR>\Microsoft.v6.1.PowerShell_profile.ps1'"
```

Проверка:

```powershell
idf.py --version
echo $env:IDF_PATH
```

`idf.py --version` должен показать 6.0 или новее.

### Windows: классический установщик {/* #windows-classic */}

```bat
C:\Espressif\frameworks\esp-idf-v6.1\export.bat
```

```powershell
. C:\Espressif\frameworks\esp-idf-v6.1\export.ps1
```

### Linux и macOS {/* #linux-macos */}

```bash
. $HOME/esp/esp-idf/export.sh
```

## Проверка окружения {/* #check */}

```bash
idf.py --version
```

Если версия ниже 6.0, обновите ESP-IDF. Локальный `.vscode/settings.json` может
указывать на старую версию — это не источник истины.

Дальше: [сборка прошивки](/docs/umni-uni/build).

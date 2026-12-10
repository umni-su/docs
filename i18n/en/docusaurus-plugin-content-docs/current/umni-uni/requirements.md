---
title: Requirements
sidebar_label: Requirements
sidebar_position: 2
description: "What you need to build UMNI Uni: ESP-IDF 6.0+, ESP32, 4 MB flash, and a USB-UART adapter."
---

## Hardware {/* #hardware */}

| Component | Requirement |
| --- | --- |
| Chip | Classic ESP32 (Xtensa), 4 MB flash |
| Port | USB-UART: CP210x, CH340, or similar |
| Cable | USB data cable, not power-only |

The firmware targets classic ESP32. A different chip requires a new pinout and
ADC configuration.

## Software {/* #software */}

| Component | Requirement |
| --- | --- |
| ESP-IDF | **6.0 or newer**, tested on 6.1.1 |
| Python | bundled with ESP-IDF (venv); no separate install |
| Git | for cloning and version info |
| USB-UART driver | CP210x or CH340 if the board is not detected |

The `um_automations` and `um_network` components require ESP-IDF `>= 6.0`.
ESP-IDF 5.5.x fails in the component manager.

## Activate ESP-IDF {/* #activate */}

All `idf.py` commands must run inside the ESP-IDF environment. Otherwise you
will get `idf.py: command not found` or a Python venv error.

### Windows: ESP-IDF Installation Manager {/* #windows-eim */}

After EIM installation, activate the profile in a new PowerShell window. The
exact path depends on the version and install directory:

```powershell
powershell -ExecutionPolicy Bypass -NoExit -Command "& '<TOOLS_DIR>\Microsoft.v6.1.PowerShell_profile.ps1'"
```

Check:

```powershell
idf.py --version
echo $env:IDF_PATH
```

`idf.py --version` must report 6.0 or newer.

### Windows: classic installer {/* #windows-classic */}

```bat
C:\Espressif\frameworks\esp-idf-v6.1\export.bat
```

```powershell
. C:\Espressif\frameworks\esp-idf-v6.1\export.ps1
```

### Linux and macOS {/* #linux-macos */}

```bash
. $HOME/esp/esp-idf/export.sh
```

## Verify {/* #check */}

```bash
idf.py --version
```

If the version is older than 6.0, update ESP-IDF. A local `.vscode/settings.json`
may point to an older version; it is not the source of truth.

Next: [build the firmware](/docs/umni-uni/build).

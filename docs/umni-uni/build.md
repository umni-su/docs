---
title: Сборка прошивки
sidebar_label: Сборка
sidebar_position: 3
description: "Как собрать UMNI Uni: профили устройств, set-target, production-сборка и release.py."
---

## Коротко {/* #quick */}

```bash
idf.py -D UMNI_DEVICE=umni-c1 set-target esp32
idf.py build
```

Готовый образ — `build/umni-uni.bin`.

## Почему нужен set-target {/* #set-target */}

`UMNI_DEVICE` — это CMake-переменная, а не Kconfig-символ. Она выбирает файл
`configs/sdkconfig.defaults.<устройство>` и добавляет макрос `UMNI_DEVICE="..."`.

`SDKCONFIG_DEFAULTS` применяются **только при создании `sdkconfig`**. Если
`sdkconfig` уже существует, команда

```bash
idf.py -D UMNI_DEVICE=umni-c1-mini build
```

не переключит профиль: сборка пройдёт со старым конфигом.

Правильный способ:

```bash
idf.py -D UMNI_DEVICE=umni-c1-mini set-target esp32
idf.py build
```

`set-target` переименует `sdkconfig` в `sdkconfig.old` и очистит `build/`.

Эквивалент без `set-target`:

```powershell
Remove-Item sdkconfig -ErrorAction SilentlyContinue
idf.py -D UMNI_DEVICE=umni-c1-mini fullclean build
```

```bash
rm -f sdkconfig && idf.py -D UMNI_DEVICE=umni-c1-mini fullclean build
```

## Порядок аргументов {/* #argument-order */}

Параметры `-D` и `-B` — глобальные опции `idf.py`. Ставьте их **до** действия:

```bash
# правильно
idf.py -D UMNI_DEVICE=umni-c1 -B build-c1 build

# неправильно: build уже начался
idf.py build -D UMNI_DEVICE=umni-c1
```

## Несколько профилей параллельно {/* #parallel-profiles */}

Чтобы не пересоздавать общий `sdkconfig`, задайте каждому профилю свой файл
конфигурации и каталог сборки:

```powershell
$root = (Get-Location).Path

idf.py -B build-c1    -D SDKCONFIG="$root/sdkconfig.c1"    -D UMNI_DEVICE=umni-c1      build
idf.py -B build-mini  -D SDKCONFIG="$root/sdkconfig.mini"  -D UMNI_DEVICE=umni-c1-mini build
```

- `SDKCONFIG` при первой сборке должен указывать на **несуществующий** файл —
  тогда применятся defaults профиля.
- `sdkconfig.c1` и `sdkconfig.mini` не игнорируются git. Не коммитьте их.
- Две сборки в одном дереве одновременно лучше не запускать: общие
  `managed_components/` и `dependencies.lock`.

## Production-сборка {/* #production */}

Production-настройки лежат в `configs/sdkconfig.prod` и применяются только при
`UMNI_PROD=1`:

```powershell
$root = (Get-Location).Path
idf.py -B build-c1-prod -D SDKCONFIG="$root/sdkconfig.c1-prod" `
       -D UMNI_DEVICE=umni-c1 -D UMNI_PROD=1 build
```

Что меняется:

- `-Os` вместо `-Og`;
- mbedTLS только с TLS-клиентом, без лишних парсеров и кривых;
- отключён IPv6;
- Wi-Fi только WPA2-PSK/OPEN, без WPA3/OWE/Enterprise.

При переключении dev/prod в одном build-каталоге удалите `sdkconfig`:
defaults применяются только при его создании.

## Все профили сразу {/* #release-script */}

```powershell
python tools/release.py            # dev
python tools/release.py --prod     # production
python tools/release.py --clean --prod
```

Скрипт собирает профили, складывает образы в `releases/` и проверяет, что образ
влезает в OTA-слот. Он также предупреждает об изменении `dependencies.lock`.
`build-*/` и `releases/*.bin` — артефакты, в git не коммитятся.

## Проверка результата {/* #verify */}

```powershell
Select-String -Path sdkconfig -Pattern '^CONFIG_UM_FEATURE_'
Select-String -Path build/CMakeCache.txt -Pattern '^UMNI_DEVICE:|^SDKCONFIG_DEFAULTS:'
idf.py size
```

Смотрите не только на размер файла, но и на свободное место в OTA-слоте. Текущая
таблица `partitions.csv` даёт OTA-слот **1,875 МБ**.

## Если что-то пошло не так {/* #troubleshooting */}

- Профиль не меняется — см. [set-target](#set-target).
- Образ не влезает — проверьте `idf.py size`, уберите лишние зависимости или
  используйте production-сборку.
- Ошибка component manager — проверьте версию ESP-IDF, она должна быть 6.0+.
- Не собирается `umni-ot` — это известная проблема, см.
  [известные проблемы](/docs/umni-uni/troubleshooting).

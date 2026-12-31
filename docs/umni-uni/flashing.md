---
title: Прошивка и OTA
sidebar_label: Прошивка и OTA
sidebar_position: 4
description: "Как прошить UMNI Uni по USB, стереть flash и обновить прошивку по воздуху."
---

## Найти порт {#port}

На Windows порт виден в диспетчере устройств как `COMx`. На Linux — `/dev/ttyUSB0`
или `/dev/ttyACM0`. Порт можно задать флагом `-p` или переменной `ESPPORT`.

## Прошить по USB {#usb}

```powershell
# прошить и открыть монитор
idf.py -p COM29 flash monitor

# только прошить
idf.py -p COM29 flash

# только приложение, без bootloader и таблицы разделов
idf.py -p COM29 app-flash

# только монитор, выход — Ctrl+]
idf.py -p COM29 monitor
```

Скорость и режим flash (`dio`, 40 МГц, 4 МБ) заданы в образе и применяются
автоматически.

## Полное стирание {#erase}

```powershell
idf.py -p COM29 erase-flash
```

Удаляет NVS, SPIFFS-конфиги и OTA-данные. Используйте осознанно: после стирания
контроллер потеряет настройки сети и пользователей.

Если плата зациклилась на неудачном OTA, достаточно стереть OTA-метаданные:

```powershell
idf.py -p COM29 erase-otadata
```

## OTA {#ota}

В прошивке две OTA-секции: `ota_0` и `ota_1`. Обновление идёт через
`POST /api/ota/update` компонента `um_webserver`.

- Авторизация — как у остальных `/api/*`: Bearer-токен или trust HMAC.
- Перед записью проверяется `project_name` образа. Он должен совпадать с
  профилем сборки, иначе ответ `400 Firmware is not for this device`.
- Тип устройства возвращает `GET /api/systeminfo` в поле `device`.
- После неудачного OTA можно вернуться к прежней прошивке через
  `idf.py -p COM29 erase-otadata`.

Подробности авторизации — в
[`components/um_trust/README.md`](https://github.com/umni-su/umni-uni/blob/main/components/um_trust/README.md).

## Прошивка через ESP Launchpad (браузер) {#esp-launchpad}

[ESP Launchpad](https://espressif.github.io/esp-launchpad/) умеет прошивать ESP32
прямо из браузера через Web Serial — без `idf.py` и esptool. Нужен настольный
Chrome или Edge (Firefox/Safari Web Serial не поддерживают).

1. Откройте <https://espressif.github.io/esp-launchpad/> и перейдите на вкладку
   **Custom firmware** («Choose your own built firmware image from local
   storage to flash and use»).
2. Подключите плату по USB и закройте всё, что занимает порт: `idf.py monitor`,
   терминалы, другой веб-флашер. Если контроллер не переходит в режим
   загрузки сам, зажмите **BOOT**, кратко нажмите **EN/RST** и отпустите
   **BOOT**.
3. Нажмите **Connect** и выберите COM-порт платы.
4. Для полной прошивки добавьте четыре файла из каталога сборки и укажите
   каждому свой **Flash Address** (кнопка **Add File** / перетаскивание файла):

| Flash Address | Файл (пример для `umni-c1`) | Что это |
| --- | --- | --- |
| `0x1000` | `build-c1/bootloader/bootloader.bin` | загрузчик |
| `0x8000` | `build-c1/partition_table/partition-table.bin` | таблица разделов |
| `0x10000` | `build-c1/ota_data_initial.bin` | начальные OTA-метаданные (`ota_0`) |
| `0x40000` | `build-c1/umni-c1.bin` | прошивка профиля |

Имя файла приложения совпадает с профилем: `build-<профиль>/<UMNI_DEVICE>.bin`
(`umni-c1.bin`, `umni-c1-mini.bin`, `umni-c1-v2.bin`). Адреса `0x1000`, `0x8000`
и `0x10000` фиксированы для ESP32, а `0x40000` — это начало раздела `ota_0` в
`partitions.csv`. Если таблица разделов менялась, сверьтесь с
`build-<профиль>/flash_args`.

5. Нажмите **Program**, дождитесь окончания записи и перезагрузите плату
   (кнопка **EN/RST** или отключение питания).

::: info

Режим и частота flash (`dio`, 40 МГц, размер 4 МБ) уже заданы в заголовках
образов — отдельно их указывать не нужно.

Файлы из `releases/*.bin` содержат только приложение: для полной прошивки через
ESP Launchpad нужны также `bootloader.bin`, `partition-table.bin` и
`ota_data_initial.bin` из каталога сборки.

ESP Launchpad не стирает flash целиком. Если плата ранее использовалась или
таблица разделов могла отличаться, сначала выполните
`idf.py -p COMx erase-flash` (или `erase-flash` в esptool): иначе останутся
старые NVS/SPIFFS-настройки. Для обновления только приложения на уже прошитой
плате достаточно записать `<UMNI_DEVICE>.bin` по адресу `0x40000`.

:::

## Ручная прошивка через esptool {#esptool}

Если `idf.py` недоступен, можно прошить собранные файлы напрямую. Команда
соответствует `build-<профиль>/flash_args` (для `umni-c1` — `build-c1/flash_args`):

```powershell
python -m esptool --chip esp32 -b 460800 --before default-reset --after hard-reset write-flash `
  --flash-mode dio --flash-size 4MB --flash-freq 40m `
  0x1000 build-c1\bootloader\bootloader.bin `
  0x8000 build-c1\partition_table\partition-table.bin `
  0x10000 build-c1\ota_data_initial.bin `
  0x40000 build-c1\umni-c1.bin
```

Адрес `0x40000` соответствует текущей таблице `partitions.csv`. Если таблица
разделов менялась, сверьтесь с `build-<профиль>/flash_args`.

## После прошивки {#after-flash}

Контроллер поднимает сеть и веб-сервер согласно профилю. Дальше его можно найти
через [UMNI UNI TOOL](/docs/umni-uni-tool/) или открыть веб-интерфейс по
адресу, который выдал DHCP. Настройки сети зависят от профиля и выбранного
способа подключения.

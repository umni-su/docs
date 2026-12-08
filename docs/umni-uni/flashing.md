---
title: Прошивка и OTA
sidebar_label: Прошивка и OTA
sidebar_position: 4
description: "Как прошить UMNI Uni по USB, стереть flash и обновить прошивку по воздуху."
---

## Найти порт {/* #port */}

На Windows порт виден в диспетчере устройств как `COMx`. На Linux — `/dev/ttyUSB0`
или `/dev/ttyACM0`. Порт можно задать флагом `-p` или переменной `ESPPORT`.

## Прошить по USB {/* #usb */}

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

## Полное стирание {/* #erase */}

```powershell
idf.py -p COM29 erase-flash
```

Удаляет NVS, SPIFFS-конфиги и OTA-данные. Используйте осознанно: после стирания
контроллер потеряет настройки сети и пользователей.

Если плата зациклилась на неудачном OTA, достаточно стереть OTA-метаданные:

```powershell
idf.py -p COM29 erase-otadata
```

## OTA {/* #ota */}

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

## Ручная прошивка через esptool {/* #esptool */}

Если `idf.py` недоступен, можно прошить собранные файлы напрямую. Команда
соответствует `build/flash_args`:

```powershell
python -m esptool --chip esp32 -b 460800 --before default-reset --after hard-reset write-flash `
  --flash-mode dio --flash-size 4MB --flash-freq 40m `
  0x1000 build\bootloader\bootloader.bin `
  0x8000 build\partition_table\partition-table.bin `
  0x10000 build\ota_data_initial.bin `
  0x40000 build\umni-uni.bin
```

Адрес `0x40000` соответствует текущей таблице `partitions.csv`. Если таблица
разделов менялась, сверьтесь с `build/flash_args`.

## После прошивки {/* #after-flash */}

Контроллер поднимает сеть и веб-сервер согласно профилю. Дальше его можно найти
через [UMNI UNI TOOL](/docs/umni-uni-tool) или открыть веб-интерфейс по
адресу, который выдал DHCP. Настройки сети зависят от профиля и выбранного
способа подключения.

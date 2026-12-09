---
title: UMNI UNI TOOL
sidebar_label: Обзор
sidebar_position: 1
slug: /umni-uni-tool
description: "Приложение UMNI UNI TOOL для Windows и Android — поиск контроллеров, настройка и обновление прошивки."
---

![Окно UMNI UNI TOOL](/img/umni-uni-tool/index/app-window.png)

**UMNI UNI TOOL** — приложение для управления контроллерами UMNI с Windows и
Android. Оно работает с тем же REST HTTP API, что и веб-интерфейс прошивки
[UMNI Uni](/docs/umni-uni).

- Исходники: [github.com/umni-su/umni-uni-tool](https://github.com/umni-su/umni-uni-tool)
- Стек: Tauri 2 + Vue 3 + Vuetify.
- Платформы: Windows (MSI) и Android (APK).
- Готовые сборки: [GitHub Releases](https://github.com/umni-su/umni-uni-tool/releases).

## Что умеет {/* #features */}

- Искать контроллеры в локальной сети.
- Показывать состояние устройства и датчиков.
- Настраивать параметры контроллера.
- Обновлять прошивку по OTA.
- Принимать syslog по UDP для диагностики.
- Работать с несколькими контроллерами.

Экраны приложения:

| Раздел | Что показывает |
| --- | --- |
| Главный экран | Сводка по устройству и быстрые действия |
| Климат | OpenTherm, температуры и режимы котла |
| DIO | Дискретные входы и выходы |
| 1-Wire | Датчики температуры DS18B20 |
| RF433 | Сканирование и работа с RF-устройствами |

| Главный экран | Климат |
| --- | --- |
| ![Главный экран](/img/umni-uni-tool/index/home.png) | ![Климат](/img/umni-uni-tool/index/climate.png) |

| DIO | 1-Wire | RF433 |
| --- | --- | --- |
| ![DIO](/img/umni-uni-tool/index/dio.png) | ![1-Wire](/img/umni-uni-tool/index/onewire.png) | ![RF433](/img/umni-uni-tool/index/rf433.png) |

## Установка {/* #install */}

1. Откройте [страницу релизов](https://github.com/umni-su/umni-uni-tool/releases).
2. Для Windows скачайте `.msi`, для Android — `.apk`.
3. Установите приложение и разрешите доступ к локальной сети, если система
   спросит.

Приложение общается с контроллером по HTTP. Компьютер или телефон должны
находиться в той же сети, что и контроллер, либо иметь к ней доступ.

## Поиск контроллера {/* #discovery */}

UMNI Uni публикует mDNS-сервис `_umni_api._tcp`. UMNI UNI TOOL слушает его и
показывает найденные устройства. Если контроллер не находится:

- проверьте, что устройство и телефон/компьютер в одной подсети;
- разрешите приложению доступ к локальной сети;
- проверьте, что на контроллере включён веб-сервер;
- попробуйте добавить устройство по IP вручную.

## Syslog {/* #syslog */}

Приложение может принимать syslog по UDP. По умолчанию используется порт
`514`; порт и параметры хранятся в `syslog.json` и модуле
`src/store/modules/syslog.js`.

Формат сообщения: `<PRI>hostname tag: {...}`. События доступны в Tauri как
`syslog-data` и `syslog-status`. Полезные события: `rest`, `rf433_scan`,
`fw_update`.

:::note[Порты ниже 1024]

На Linux, macOS и Android порт ниже 1024 требует повышенных прав. Если не
хотите запускать приложение от администратора, выберите порт выше 1024.

:::

## Ограничения {/* #limitations */}

- Приложение работает через REST API: набор доступных настроек зависит от
  профиля прошивки и версии UMNI Uni.
- Для OTA нужен совместимый образ: прошивка проверяет `project_name`.

## Разработка {/* #development */}

Локальный репозиторий на машине разработчика может называться
`Firmwares\umni-uni-frontend`, но публичное имя проекта — **umni-uni-tool**.
Не путайте его с `umni-ecosystem-frontend` — это веб-интерфейс сервера.

```powershell
npm.cmd install
npm.cmd run tauri dev
npm.cmd run tauri build
```

Правила для контрибьюторов — в
[CONTRIBUTING.md](https://github.com/umni-su/umni-uni-tool/blob/main/CONTRIBUTING.md).

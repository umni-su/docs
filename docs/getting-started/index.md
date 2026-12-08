---
title: С чего начать
sidebar_label: С чего начать
sidebar_position: 1
slug: /getting-started
description: "Три пути по документации UMNI: готовый контроллер, разработка прошивки и развёртывание экосистемы."
---

Выберите сценарий — дальше будут только нужные разделы.

## У меня есть контроллер UMNI {/* #device-owner */}

1. Посмотрите описание своего устройства, например [УМНЫЙ К1](/docs/devices/umni-c1).
2. Установите [UMNI UNI TOOL](/docs/umni-uni-tool), если нужен поиск контроллера,
   настройка или обновление прошивки с компьютера или телефона.
3. Если контроллер должен работать с сервером — откройте [экосистему «Умный Сервер»](/docs/ecosystem).

## Я разрабатываю прошивку {/* #firmware-developer */}

1. [Требования](/docs/umni-uni/requirements): ESP-IDF 6.0+, ESP32, 4 МБ flash.
2. [Сборка](/docs/umni-uni/build): профили, `set-target`, production-сборка.
3. [Профили устройств](/docs/umni-uni/profiles): что уже собирается, а что нет.
4. [Конфигурация](/docs/umni-uni/configuration): `Kconfig`, порядок `sdkconfig.defaults`.
5. [Устройство прошивки](/docs/umni-uni/architecture): компоненты, события, хранение настроек.

## Я разворачиваю сервер {/* #integrator */}

1. [Обзор экосистемы](/docs/ecosystem): из чего состоит «Умный Сервер».
2. [Исходники backend](https://github.com/umni-su/umni-ecosystem-backend) и
   [frontend](https://github.com/umni-su/umni-ecosystem-frontend).
3. REST API контроллера описан в документации прошивки; авторизация — через
   Bearer-токен или доверенное управление `um_trust`.

## Я хочу помочь с документацией {/* #contributor */}

Начните с [руководства для контрибьюторов](/docs/contributing). Там есть
локальный запуск, правила оформления, работа с медиа и переводом.

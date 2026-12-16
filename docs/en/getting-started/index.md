---
title: Getting started
sidebar_label: Getting started
sidebar_position: 1
description: "Three paths through the UMNI documentation: a ready controller, firmware development, and server deployment."
---

Pick the path that matches your task.

## I have a UMNI controller {#device-owner}

1. Read the device page, for example [UMNI-C1](/docs/devices/umni-c1/).
2. Install [UMNI UNI TOOL](/docs/umni-uni-tool/) if you need discovery,
   configuration, or firmware updates from a PC or phone.
3. If the controller must talk to a server, open the
   [Smart Server ecosystem](/docs/ecosystem/).

## I develop firmware {#firmware-developer}

1. [Requirements](/docs/umni-uni/requirements/): ESP-IDF 6.0+, ESP32, 4 MB flash.
2. [Build](/docs/umni-uni/build/): profiles, `set-target`, production builds.
3. [Device profiles](/docs/umni-uni/profiles/): what builds today and what does not.
4. [Configuration](/docs/umni-uni/configuration/): Kconfig and `sdkconfig.defaults`.
5. [Firmware architecture](/docs/umni-uni/architecture/): components, events, storage.

## I deploy the server {#integrator}

1. [Ecosystem overview](/docs/ecosystem/): what the Smart Server consists of.
2. [Server deployment](/docs/ecosystem/deployment/) (in Russian): prebuilt image
   install, environment, updates, and local source builds.
3. [Backend source](https://github.com/umni-su/umni-ecosystem-backend) and
   [frontend source](https://github.com/umni-su/umni-ecosystem-frontend).
4. Controller REST API and `um_trust` authentication are documented in the
   firmware section.

## I want to help with docs {#contributor}

Start with the [contributor guide](/docs/contributing/): local setup,
writing rules, media, and translations.

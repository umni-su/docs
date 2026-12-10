---
title: UMNI Uni firmware
sidebar_label: Overview
sidebar_position: 1
slug: /umni-uni
description: "UMNI Uni firmware for ESP32-based UMNI controllers — features, profiles, and documentation map."
---

**UMNI Uni** is a single firmware for the UMNI controller family. The same code
is built for different devices through profiles in `configs/`.

- Target: classic **ESP32**, 4 MB flash.
- Toolchain: **ESP-IDF 6.0+**. Tested on 6.1.1.
- Entry point: `main/main.c`; configuration: `main/Kconfig.projbuild`.
- Source: [github.com/umni-su/umni-uni](https://github.com/umni-su/umni-uni).

## Features {/* #features */}

The feature set depends on the device profile. The full `umni-c1` configuration
includes:

- Ethernet (W5500 over SPI) and Wi-Fi;
- web server with REST API, SSE, and OTA;
- digital inputs and outputs on PCF8574;
- open collectors, buzzer, and alarm input;
- OpenTherm for gas boilers;
- 1-Wire (DS18B20), NTC thermistors, and analog inputs;
- RF433, automations, cron, and an event log;
- trusted control with HMAC and webhooks.

## Device profiles {/* #profiles */}

| Profile | Purpose | Status |
| --- | --- | --- |
| `umni-c1` | Full configuration: Ethernet + Wi-Fi, 2 open collectors, 6 inputs / 8 outputs, OpenTherm, 1-Wire, NTC, analog inputs, RF433 | Builds |
| `umni-c1-mini` | Reduced C1: 2 inputs / 4 outputs, no open collectors, alarm, or analog inputs | Builds |
| `umni-c1-v2` | C1 revision with different I2C/SPI and one open collector | Builds |
| `umni-ot` | Placeholder profile | Does not build: empty profile |
| `umni-skud` | Access-control profile | No profile file |

See [Device profiles](/docs/umni-uni/profiles) for the feature matrix and pinout. Statuses
were verified on 2026-12-07 with ESP-IDF 6.1.1. When in doubt, build the profile
and check `configs/`.

## Section map {/* #map */}

- [Requirements](/docs/umni-uni/requirements) — what to install before the first build.
- [Build](/docs/umni-uni/build) — `set-target`, dev/prod, `release.py`.
- [Flashing and OTA](/docs/umni-uni/flashing) — USB, full erase, over-the-air updates.
- [Device profiles](/docs/umni-uni/profiles) — features, pins, image sizes.
- [Configuration](/docs/umni-uni/configuration) — Kconfig, defaults order, flash layout.
- [Firmware architecture](/docs/umni-uni/architecture) — components and init order.
- [REST API](/docs/umni-uni/rest-api) - auth, response format, and all endpoints.
- [Firmware modules](/docs/umni-uni/modules) - component reference, starting with OpenTherm.
- [Known issues](/docs/umni-uni/troubleshooting) - verified pitfalls.

:::warning[Docs and code]

The firmware README can lag behind `configs/` and `AGENTS.md`. In this
documentation the source of truth is `sdkconfig.defaults`,
`configs/sdkconfig.defaults.*`, `main/Kconfig.projbuild`, and `partitions.csv`.

:::

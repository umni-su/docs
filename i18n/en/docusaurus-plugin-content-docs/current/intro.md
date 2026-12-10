---
title: UMNI documentation
sidebar_label: Introduction
sidebar_position: 1
slug: /intro
description: "Documentation for UMNI Uni firmware, UMNI UNI TOOL, and the Smart Server ecosystem."
---

UMNI is a family of automation controllers and the software around them. This
documentation keeps the important facts in one place instead of scattering them
across repositories.

## Three parts of the ecosystem {/* #parts */}

| Part | What it is | Start here |
| --- | --- | --- |
| **UMNI Uni** | One firmware for UMNI controllers based on ESP32. One codebase, per-device profiles. | [Firmware overview](/docs/umni-uni) |
| **UMNI UNI TOOL** | Windows and Android app for discovering, configuring, and updating controllers. | [App overview](/docs/umni-uni-tool) |
| **Smart Server** | Server side: controller pairing, automations, notifications, and the web UI. | [Ecosystem overview](/docs/ecosystem) |

Device documentation lives in a separate section: [UMNI-C1 (UMNY K1)](/docs/devices/umni-c1) —
a controller with Ethernet, Wi-Fi, OpenTherm, 1-Wire, and digital I/O.

## How to read this documentation {/* #how-to-read */}

- Already have a controller? Start with the device docs and [UMNI UNI TOOL](/docs/umni-uni-tool).
- Building firmware? Read [requirements](/docs/umni-uni/requirements) and [build](/docs/umni-uni/build).
- Deploying a server? Start with the [ecosystem overview](/docs/ecosystem).
- Want to fix or extend a page? See the [contributor guide](/docs/contributing).

:::info[Documentation status]

Some sections are still in progress. Firmware facts are checked against the
[UMNI Uni source code](https://github.com/umni-su/umni-uni), not old articles.
When docs and `configs/` disagree, the code is right.

:::

## Reporting issues {/* #feedback */}

- Documentation bug or typo — open an issue or pull request in the
  [docs repository](https://github.com/umni-su/docs).
- Firmware bug — [umni-su/umni-uni](https://github.com/umni-su/umni-uni).
- App bug — [umni-su/umni-uni-tool](https://github.com/umni-su/umni-uni-tool).

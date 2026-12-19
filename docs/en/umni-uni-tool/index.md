---
title: UMNI UNI TOOL
sidebar_label: UMNI UNI TOOL
sidebar_position: 1
description: "UMNI UNI TOOL for Windows and Android: discover controllers, configure them, and update firmware."
---

![UMNI UNI TOOL window](/img/umni-uni-tool/index/app-window.png)

**UMNI UNI TOOL** is an app for managing UMNI controllers from Windows and
Android. It uses the same REST HTTP API as the [UMNI Uni](/docs/umni-uni/)
firmware web interface.

- Source: [github.com/umni-su/umni-uni-tool](https://github.com/umni-su/umni-uni-tool)
- Stack: Tauri 2 + Vue 3 + Vuetify.
- Platforms: Windows (MSI/NSIS) and Android (APK/AAB).
- Builds: [GitHub Releases](https://github.com/umni-su/umni-uni-tool/releases).

## Features {#features}

- Discover controllers on the local network.
- Show device and sensor state.
- Change controller settings.
- Update firmware over OTA.
- Receive syslog over UDP for diagnostics.
- Work with multiple controllers.
- Bind to the **Smart Server** and use the Presence voice assistant: text
  requests, push-to-talk audio upload, and speech playback when the local STT
  and TTS models are prepared on the server. Details are currently in Russian:
  [Voice assistant and API](/docs/ecosystem/presence/voice/).

App screens:

| Section | What it shows |
| --- | --- |
| Home | Device summary and quick actions |
| Climate | OpenTherm, temperatures, and boiler modes |
| DIO | Digital inputs and outputs |
| 1-Wire | DS18B20 temperature sensors |
| RF433 | RF device scanning and control |
| Smart Server → Voice assistant | Server binding, text requests, PTT input, history and speech playback |

| Home | Climate |
| --- | --- |
| ![Home](/img/umni-uni-tool/index/home.png) | ![Climate](/img/umni-uni-tool/index/climate.png) |

| DIO | 1-Wire | RF433 |
| --- | --- | --- |
| ![DIO](/img/umni-uni-tool/index/dio.png) | ![1-Wire](/img/umni-uni-tool/index/onewire.png) | ![RF433](/img/umni-uni-tool/index/rf433.png) |

## Install {#install}

1. Open the [releases page](https://github.com/umni-su/umni-uni-tool/releases).
2. Download `.msi` for Windows. For Android use `.apk` for `arm64-v8a` on
   modern devices or `armeabi-v7a` on older 32-bit ones. The universal build
   works for both but is larger.
3. Install the app and allow local network access if prompted.

::: info AAB and APK

An `.aab` file is meant for app stores and cannot be installed on a phone
directly. Use `.apk` for manual installation.

:::

The app talks to the controller over HTTP. The computer or phone must be on the
same network as the controller, or have access to it.

## Controller discovery {#discovery}

UMNI Uni publishes the `_umni_api._tcp` mDNS service. UMNI UNI TOOL browses it
and shows discovered devices. If the controller is not found:

- check that the device and the phone/computer are on the same subnet;
- allow local network access for the app;
- check that the web server is enabled on the controller;
- add the device by IP manually.

## Syslog {#syslog}

The app can receive syslog over UDP. The default port is `514`; the port and
other settings are stored in `syslog.json` and `src/store/modules/syslog.js`.

Message format: `<PRI>hostname tag: {...}`. Events are available in Tauri as
`syslog-data` and `syslog-status`. Useful events: `rest`, `rf433_scan`, and
`fw_update`.

::: info Ports below 1024

On Linux, macOS, and Android, ports below 1024 require elevated privileges. Pick
a port above 1024 if you do not want to run the app as administrator.

:::

## Smart Server and voice {#smart-server}

The **Smart Server → Voice assistant** section binds the tool to a server using
its URL and an account with the `presence:voice` permission. The access token is
saved in `smart-server.json`; the password is stored separately in the OS
credential store (Windows Credential Manager / macOS Keychain / Secret Service)
via Rust keyring and is never written to `smart-server.json`. On `401` the tool
re-authenticates with the saved password and retries the request; **Forget
binding** removes both the token and the saved password. On platforms without a
secure store (for example Android without native wiring), only the token is
kept and you have to sign in again after it expires.

Text requests work immediately after binding. The push-to-talk microphone button
is enabled when `/api/voice/status` reports `stt.available: true`; speech playback
is enabled when it reports `tts.available: true`. The server uses local
`faster-whisper` (model `small`) and `Piper` speech; they become available after
the models are prepared in `storage/models/voice/` and enabled in
`env_config/.env`. If a provider is disabled or a model is missing, the status
returns `available: false` with a reason in `detail`, and audio endpoints return
`503`; text commands keep working. Full reference (in Russian):
[Voice assistant and API](/docs/ecosystem/presence/voice/).

## Limitations {#limitations}

- The app uses the REST API; available settings depend on the firmware profile
  and UMNI Uni version.
- OTA requires a compatible image: the firmware checks `project_name`.

## Development {#development}

The local repo on a developer machine may be called
`Firmwares\umni-uni-frontend`, but the public project name is **umni-uni-tool**.
Do not confuse it with `umni-ecosystem-frontend`, the server web UI.

```powershell
npm.cmd install
npm.cmd run tauri dev
npm.cmd run tauri build
```

### Release build {#build}

The app version has a single source: `package.json`. The Tauri config reads it
via `"version": "../package.json"`, so change the version only in
`package.json`. Bump it before every store release and before updating an APK
over an older build: the Android `versionCode` is derived from the same version.

```powershell
# Windows: MSI/NSIS
npm.cmd run tauri build

# Android: separate APKs for arm64-v8a and armeabi-v7a
npm.cmd run android:apk

# Android: one universal APK with both ABIs
npm.cmd run android:apk:universal

# Android: AAB for app stores
npm.cmd run android:aab
```

Android artifacts are written to
`src-tauri/target/release/bundle/android/` as
`umni-uni-tool_<version>_android_<abi>.apk` or `.aab`. Both `arm64-v8a` and
`armeabi-v7a` are built; `x86`/`x86_64` are not released.

Release builds use LTO, strip, and `opt-level = "s"`. HTTPS support in
`reqwest` is kept enabled.

Contributor rules are in
[CONTRIBUTING.md](https://github.com/umni-su/umni-uni-tool/blob/main/CONTRIBUTING.md).

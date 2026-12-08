---
title: Building the firmware
sidebar_label: Build
sidebar_position: 3
description: "How to build UMNI Uni: device profiles, set-target, production builds, and release.py."
---

## Quick start {/* #quick */}

```bash
idf.py -D UMNI_DEVICE=umni-c1 set-target esp32
idf.py build
```

The image is written to `build/umni-uni.bin`.

## Why set-target matters {/* #set-target */}

`UMNI_DEVICE` is a CMake variable, not a Kconfig symbol. It selects
`configs/sdkconfig.defaults.<device>` and defines the C macro `UMNI_DEVICE="..."`.

`SDKCONFIG_DEFAULTS` are applied **only when `sdkconfig` is created**. If
`sdkconfig` already exists, this command does not switch the profile:

```bash
idf.py -D UMNI_DEVICE=umni-c1-mini build
```

Use:

```bash
idf.py -D UMNI_DEVICE=umni-c1-mini set-target esp32
idf.py build
```

`set-target` renames `sdkconfig` to `sdkconfig.old` and cleans `build/`.

Equivalent without `set-target`:

```powershell
Remove-Item sdkconfig -ErrorAction SilentlyContinue
idf.py -D UMNI_DEVICE=umni-c1-mini fullclean build
```

```bash
rm -f sdkconfig && idf.py -D UMNI_DEVICE=umni-c1-mini fullclean build
```

## Argument order {/* #argument-order */}

`-D` and `-B` are global `idf.py` options. Put them before the action:

```bash
# correct
idf.py -D UMNI_DEVICE=umni-c1 -B build-c1 build

# wrong: build already started
idf.py build -D UMNI_DEVICE=umni-c1
```

## Multiple profiles {/* #parallel-profiles */}

Give each profile its own config and build directory:

```powershell
$root = (Get-Location).Path

idf.py -B build-c1    -D SDKCONFIG="$root/sdkconfig.c1"    -D UMNI_DEVICE=umni-c1      build
idf.py -B build-mini  -D SDKCONFIG="$root/sdkconfig.mini"  -D UMNI_DEVICE=umni-c1-mini build
```

- On the first build, `SDKCONFIG` must point to a **non-existent** file so the
  profile defaults are applied.
- `sdkconfig.c1` and `sdkconfig.mini` are not git-ignored. Do not commit them.
- Do not run two builds in the same tree at the same time: they share
  `managed_components/` and `dependencies.lock`.

## Production build {/* #production */}

Production settings live in `configs/sdkconfig.prod` and are applied only with
`UMNI_PROD=1`:

```powershell
$root = (Get-Location).Path
idf.py -B build-c1-prod -D SDKCONFIG="$root/sdkconfig.c1-prod" `
       -D UMNI_DEVICE=umni-c1 -D UMNI_PROD=1 build
```

What changes:

- `-Os` instead of `-Og`;
- mbedTLS only with a TLS client, without unused parsers and curves;
- IPv6 disabled;
- Wi-Fi only WPA2-PSK/OPEN, no WPA3/OWE/Enterprise.

When switching dev/prod in the same build directory, delete `sdkconfig`:
defaults are applied only when it is created.

## Build all profiles {/* #release-script */}

```powershell
python tools/release.py            # dev
python tools/release.py --prod     # production
python tools/release.py --clean --prod
```

The script builds the profiles, puts images into `releases/`, and checks that
each image fits into the OTA slot. It also warns when `dependencies.lock`
changes. `build-*/` and `releases/*.bin` are artifacts and are not committed.

## Verify {/* #verify */}

```powershell
Select-String -Path sdkconfig -Pattern '^CONFIG_UM_FEATURE_'
Select-String -Path build/CMakeCache.txt -Pattern '^UMNI_DEVICE:|^SDKCONFIG_DEFAULTS:'
idf.py size
```

Check free space in the OTA slot, not just the file size. The current
`partitions.csv` gives each OTA slot **1.875 MB**.

## Troubleshooting {/* #troubleshooting */}

- Profile does not change — see [set-target](#set-target).
- Image does not fit — check `idf.py size`, remove dependencies, or use a
  production build.
- Component manager error — check that ESP-IDF is 6.0+.
- `umni-ot` does not build — known issue, see [known issues](/docs/umni-uni/troubleshooting).

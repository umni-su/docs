---
title: Smart Server ecosystem
sidebar_label: Smart Server ecosystem
sidebar_position: 1
description: "UMNI server side: controllers, automations, notifications, and the web interface."
---

The Smart Server is the server side of UMNI. It connects controllers, sensors,
and automation scenarios into one system.

## Components {#components}

| Part | Stack | Repository |
| --- | --- | --- |
| Backend | Python, FastAPI, SQLModel, PostgreSQL | [umni-ecosystem-backend](https://github.com/umni-su/umni-ecosystem-backend) |
| Frontend | Vue 3, Vuetify, Vuex, Vite | [umni-ecosystem-frontend](https://github.com/umni-su/umni-ecosystem-frontend) |

The backend is a standalone service. The frontend is a separate repository, not
a backend submodule. Do not confuse it with [UMNI UNI TOOL](/docs/umni-uni-tool/):
they are different apps.

## Features {#features}

- Connects UMNI controllers and reads their state.
- Stores settings, events, and history.
- Makes full backups of the database and files on a schedule or manually, downloads them in chunks and restores them in place (see [Backup and restore](/en/docs/ecosystem/backup/)).
- Runs automations and scenarios.
- Stores **Presence** zones with cameras, camera areas, sensors, devices, gentle
  assistance rules, and a deterministic text voice API. The new pages are
  currently in Russian only: [Presence](/docs/ecosystem/presence/) and
  [Voice assistant and API](/docs/ecosystem/presence/voice/).
- Sends notifications.
- Provides a web interface.
- Supports trusted control between devices.

Some features are still in development: RF433/Zigbee/Tuya integrations, video
analytics, Presence rule execution, and separate services. Local STT/TTS
(faster-whisper and Piper) are connected when their models are prepared.
Check the backend and frontend READMEs for the current status instead of old
articles.

## Backend notes {#backend}

- Entry point: `main.py`.
- API is served under `/api`; settings live in `env_config/.env`
  (not the root `.env`).
- Migrations run only when `APP_MODE=production`; in `development` they are
  skipped silently.
- PostgreSQL uses an explicit `postgresql+psycopg2` URL; otherwise SQLAlchemy
  may pick the wrong driver.

These details matter for deployment and debugging. See the
[backend AGENTS.md](https://github.com/umni-su/umni-ecosystem-backend/blob/main/AGENTS.md).

## Deployment {#deploy}

The server is deployed with Docker from prebuilt images: PostgreSQL, backend,
and frontend. See [Server deployment](/docs/ecosystem/deployment/) (in Russian)
for installation steps, environment settings, updates, and local source builds.

Production needs:

- a Linux server or VM with Docker Engine and Compose;
- PostgreSQL (included in the stack);
- an `env_config/.env` file with `APP_MODE=production`;
- controller access to the server over HTTP;
- a reverse proxy with HTTPS if the server is exposed to the internet.

::: warning Do not expose everything

The server stores tokens and device settings. Restrict API access, use HTTPS on
the external perimeter, and do not publish PostgreSQL to the internet.

:::

## API docs {#api}

The controller REST API (not the server API) is documented in the firmware
section. Authentication uses a Bearer token or `um_trust` trusted control. For
the server API, see the OpenAPI/Swagger endpoint exposed by the backend and the
repository README.

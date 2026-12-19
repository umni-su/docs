---
title: Развёртывание сервера
sidebar_label: Развёртывание
sidebar_position: 2
description: "Установка «Умного Сервера» из Docker-образов, настройка окружения, обновление и локальная сборка из исходников."
---

«Умный Сервер» разворачивается в Docker: PostgreSQL, backend (FastAPI) и
frontend (Vue + nginx). Для production пользователь ставит готовые образы, а
разработчик собирает их из двух отдельных репозиториев.

## Варианты установки {#options}

| Сценарий | Что используется |
| --- | --- |
| Production / пользователь | Готовые образы Docker Hub + пакет развёртывания `umni-ecosystem-deploy` |
| Разработка | Локальная сборка из исходников backend и frontend |

Backend и frontend — **отдельные репозитории**, не подмодуль друг друга:
[umni-ecosystem-backend](https://github.com/umni-su/umni-ecosystem-backend) и
[umni-ecosystem-frontend](https://github.com/umni-su/umni-ecosystem-frontend).
Пакет развёртывания содержит только compose-файл, конфиг nginx, шаблоны
окружения, установщик и инструкции.

## Требования {#requirements}

- Linux-сервер или VM (рекомендуется Ubuntu 24.04/26.04) с Docker Engine и
  Compose plugin v2;
- порт веб-интерфейса `80/tcp` (или другой, заданный при установке);
- для работы с устройствами по сети — `514/udp` (syslog) и `5353/udp` (mDNS),
  сервер и устройства в одном L2-сегменте;
- права root/sudo для установки.

::: warning Linux и host-режим сети

Release-схема использует `network_mode: host` для backend и frontend — это нужно
для mDNS-поиска устройств, приёма syslog и WebRTC. На Windows Docker Desktop
host-сеть изолирована в WSL2 и multicast в LAN не проходит. Windows подходит
только для локальной разработки из исходников; для production нужен Linux.

:::

## Установка скриптом {#script}

В пакете `umni-ecosystem-deploy` лежит `install-umni-ubuntu.sh`. Он ставит
Docker (если его нет), создаёт каталоги и конфиги, запускает контейнеры и
проверяет `/api/health`.

```bash
chmod +x install-umni-ubuntu.sh
sudo ./install-umni-ubuntu.sh --open-firewall
```

После установки откройте `http://<ip-сервера>/` и пройдите мастер установки.

Основные параметры:

| Параметр | Назначение | По умолчанию |
| --- | --- | --- |
| `--dir DIR` | Каталог установки | `/opt/umni-ecosystem` |
| `--web-port PORT` | Порт веб-интерфейса | `80` |
| `--image-owner NAME` | Владелец образов на Docker Hub | `sazanof` |
| `--image-tag TAG` | Тег образов | `latest` |
| `--db-user` / `--db-password` / `--db-name` | Учётка и имя БД | `postgres` / `postgres` / `ecosystem` |
| `--storage PATH[,PATH...]` | Bind-маунт каталога хранилища | — |
| `--open-firewall` | Добавить правила ufw (веб, 514/udp, 5353/udp) | выкл. |
| `--force-config` | Перезаписать существующие конфиги (с бэкапом) | выкл. |
| `--no-start` | Подготовить файлы и Docker, не запускать стек | выкл. |

Полный список: `sudo ./install-umni-ubuntu.sh --help`.

Скрипт также умеет удалять установку:

```bash
# остановить и удалить контейнеры, данные и каталог сохраняются
sudo ./install-umni-ubuntu.sh --uninstall

# также удалить том БД, образы UMNI и каталог установки — ДАННЫЕ БУДУТ ПОТЕРЯНЫ
sudo ./install-umni-ubuntu.sh --uninstall --purge --yes
```

## Ручная установка {#manual}

Если Docker уже установлен, файлы пакета можно разложить вручную:

```bash
sudo mkdir -p /opt/umni-ecosystem/{env_config,logs,storage,plugins/custom}
sudo cp docker-compose.release.yml nginx.host.conf .env.example /opt/umni-ecosystem/
sudo cp env_config/.env.example /opt/umni-ecosystem/env_config/.env.example
cd /opt/umni-ecosystem

cp .env.example .env
cp env_config/.env.example env_config/.env
# отредактируйте оба файла: значения DB_* должны совпадать,
# в env_config/.env обязательно APP_MODE=production

sudo chown -R 1000:1000 env_config logs storage plugins

docker compose -f docker-compose.release.yml pull
docker compose -f docker-compose.release.yml up -d
docker compose -f docker-compose.release.yml ps
```

Проверка API:

```bash
curl http://127.0.0.1/api/health
```

В host-режиме backend слушает только `127.0.0.1:8000` (наружу через nginx не
публикуется), frontend отдаёт статику и проксирует `/api/` на backend,
PostgreSQL работает на bridge-сети и опубликован только на `127.0.0.1:5432`.

## Настройки окружения {#env}

Используются два независимых файла:

| Файл | Для чего | Кто читает |
| --- | --- | --- |
| `.env` в корне установки | Интерполяция docker compose: БД, образы, порт | docker compose |
| `env_config/.env` | Настройки backend: БД, `APP_MODE`, `ENCRYPTION_KEY`, пути утилит бэкапа | pydantic Settings в backend |

Корневой `.env` **не передаётся** в контейнеры. `env_config/.env` монтируется в
контейнер backend на запись: туда автоматически сохраняется сгенерированный
`ENCRYPTION_KEY`.

Ключевые моменты:

- `APP_MODE=production` в `env_config/.env` обязателен — только в этом режиме
  backend выполняет миграции БД. В `development` миграции молча пропускаются.
- `DB_NAME`, `DB_USER`, `DB_PASSWORD` в обоих файлах должны совпадать; в compose
  итоговые значения берутся из корневого `.env`.
- Не добавляйте в `env_config/.env` посторонние ключи вроде `WEB_PORT` или
  `IMAGE_*`: backend строго парсит этот файл.
- `ENCRYPTION_KEY` при чистой установке можно оставить пустым — backend создаст
  ключ сам. При переносе существующей БД ключ должен совпадать со старым, иначе
  сохранённые пароли камер и устройств не расшифруются.
- `VOICE_STT_*` и `VOICE_TTS_*` включают локальные STT (`faster-whisper`) и TTS
  (`Piper`). Модели не входят в образ: положите их в
  `storage/models/voice/` (каталог `storage` должен быть примонтирован в
  `/app/storage`) или в образ. Подробности и команды загрузки — в
  [Голосовом помощнике](/docs/ecosystem/presence/voice/).
- `BACKUP_PG_DUMP_PATH`, `BACKUP_PSQL_PATH` и `BACKUP_CHUNK_SIZE` необязательны:
  в Docker-образе `postgresql-client` уже установлен, а значения по умолчанию —
  `pg_dump`, `psql` и 4 МиБ. Для нативного запуска укажите пути к утилитам
  PostgreSQL своей версии.

Пример `env_config/.env` (значения-плейсхолдеры):

```ini
APP_MODE=production
DB_HOST=postgres
DB_USER=postgres
DB_PASSWORD=change_me
DB_NAME=ecosystem
DB_PORT=5432
LOG_LEVEL=INFO
ENCRYPTION_KEY=
```

## Обновление и резервные копии {#update}

```bash
cd /opt/umni-ecosystem
docker compose -f docker-compose.release.yml pull
docker compose -f docker-compose.release.yml up -d
```

Чтобы зафиксировать версию, задайте `IMAGE_TAG=vX.Y.Z` в `.env` (или передайте
`--image-tag` установщику). Данные БД хранятся в томе `postgres_data` и
переживают обновление; `env_config/.env` с `ENCRYPTION_KEY` перезаписывать
нельзя.

Штатный способ — встроенный сервис резервного копирования в веб-интерфейсе
(«Настройки → Резервное копирование»): полные копии БД и/или файлов по
расписанию или вручную в хранилище с ролью `backup`, с историей, скачиванием
чанками и восстановлением на месте. Подробно — на странице
[Резервное копирование](/docs/ecosystem/backup/).

Ручная резервная копия БД на случай отладки:

```bash
docker exec umni_postgres pg_dump -U <db_user> <db_name> > backup.sql
```

Дополнительно сохраните `env_config/.env` (вместе с `ENCRYPTION_KEY`), каталог
`storage/` и при наличии внешние каталоги хранилищ.

## Хранилища {#storages}

«Умный Сервер» поддерживает локальные диски, NFS, S3 и FTP. Тип хранилища и
его параметры задаются в веб-интерфейсе; список доступных типов приходит с
backend. Подробно о типах, ролях `stream`/`backup`, мониторинге и событиях —
на странице [Хранилища](/docs/ecosystem/storages/).

Для локального хранилища каталог должен быть смонтирован в контейнер backend в
`docker-compose.release.yml` (сервис `backend`):

```yaml
    volumes:
      - type: bind
        source: /mnt/rec
        target: /host/mnt/rec
```

После изменения compose перезапустите backend. Если каталог не смонтирован,
добавление хранилища вернёт ошибку «Path not found» — это ожидаемо. В БД и UI
хранится исходный путь, введённый пользователем. Backend сопоставляет пути
хоста с контейнером через `STORAGE_HOST_BASE` (по умолчанию `/host`): например,
`/mnt/rec` → `/host/mnt/rec`, а Windows-путь `D:\CameraData` → `/host/D/CameraData`.
NFS-шара монтируется на хосте или через NFS-volume в compose; S3 и FTP не
требуют монтирования.

## Сеть и безопасность {#network}

- Открывайте наружу только веб-порт (и при необходимости 514/udp, 5353/udp для
  устройств). PostgreSQL не должен быть доступен извне.
- Если сервер опубликован в интернет, поставьте перед ним reverse proxy с HTTPS;
  сервер хранит токены и настройки устройств.
- Если порт `5353/udp` занят `avahi-daemon`, остановите его или отключите.
- Для не-root backend на порту 514 может понадобиться:

```bash
echo 'net.ipv4.ip_unprivileged_port_start=0' | sudo tee /etc/sysctl.d/99-umni.conf
sudo sysctl --system
```

## Локальная сборка из исходников {#source}

Для разработки клонируйте оба репозитория рядом друг с другом и создайте
окружение:

```powershell
# структура: каталог локальной сборки с двумя репозиториями внутри
git clone https://github.com/umni-su/umni-ecosystem-backend.git
git clone https://github.com/umni-su/umni-ecosystem-frontend.git

Copy-Item .env.example .env
Copy-Item env_config\.env.example env_config\.env
# в env_config\.env проверьте APP_MODE=production

docker compose build
docker compose up -d
docker compose ps
Invoke-RestMethod http://localhost/api/health
```

Локальный `docker-compose.yml` собирает backend и frontend из их build-контекстов
(`./umni-ecosystem-backend` и `./umni-ecosystem-frontend`), поэтому имена
каталогов должны совпадать. В локальной bridge-схеме frontend проксирует `/api/`
на `backend:8000`, а данные БД хранятся в томе `postgres_data`.

```powershell
docker compose logs -f backend
docker compose down        # остановить, том БД сохраняется
docker compose down -v     # остановить и удалить том БД
```

Для WebRTC и mDNS в локальной bridge-сети может понадобиться внешний STUN/TURN
(см. `WEBRTC_STUN_URLS`) либо release-схема с host-сетью на Linux.

## Публикация образов {#publish}

В каждом из двух репозиториев лежит
`.github/workflows/docker-publish.yml`: workflow собирает образ **своего**
репозитория под `linux/amd64` и `linux/arm64` и публикует его в Docker Hub по
push git-тега `v*`, а также по кнопке ручного запуска.

Чтобы выпустить согласованный релиз:

1. Добавьте в обоих GitHub-репозиториях секреты `DOCKERHUB_USERNAME` и
   `DOCKERHUB_TOKEN` (токен с правами Read/Write).
2. Поставьте и запушьте **одинаковый** тег `vX.Y.Z` в обоих репозиториях.
3. Образы `umni-ecosystem-backend:vX.Y.Z` и `umni-ecosystem-frontend:vX.Y.Z`
   (и тег `latest`) появятся в Docker Hub.

Workflow одного репозитория не запускает сборку образа другого. Ручная
публикация без CI — через `docker compose build` и `docker compose push` с
заданными `IMAGE_OWNER` и `IMAGE_TAG` в локальном каталоге сборки (или через
`docker buildx build --push` для мультиарха).

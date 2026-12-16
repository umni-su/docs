---
title: Backup and restore
sidebar_label: Backup and restore
sidebar_position: 4
description: "Full backups of the Smart Server: components, data and files, zstd compression, schedules, streaming writes to storage, history, chunked download and in-place restore."
---

The built-in backup service saves the PostgreSQL database and/or files of the
selected components to a storage with the `backup` role. Backups can run
manually or on a schedule, be downloaded in chunks and restored in place.

## Overview {#overview}

- **Full backups only.** Every run produces an independent full backup; there is no incremental mode.
- **Selectable scope.** For each component data (database tables) and files are selected independently; the "Full" preset is available.
- **Storage.** Any active storage with the `backup` role can be a target: Local, NFS, S3 or FTP.
- **Streaming writes.** The archive is built and uploaded as a stream with zstd compression, without a temporary file on the host.
- **Schedules.** Tasks are registered in the shared backend scheduler and survive application restarts.
- **History.** Runs, statuses, sizes, checksums and events are stored in the database; audit is written through `Logger` with the DB flag.
- **Restore.** Full or selected files and database restore is performed in place by the address stored in the history record.

## Components {#components}

| Component | Data | Files |
| --- | --- | --- |
| Devices | `devices`, `device_network_interfaces` | device covers and paths from `devices.photo` |
| Sensors | `device_sensors` | files under `storage/devices/<device_id>/sensors/<sensor_id>/` and `device_sensors.photo` |
| Sensor history | `device_sensors_history` | none |
| Locations | `locations` | files under `storage/locations/<id>/` and `locations.photo` |
| Cameras | `cameras`, `camera_areas`, `camera_recordings` | camera covers and stream recordings/screenshots |
| Camera events | `camera_events` | `resized`, `original`, event recording and motions/rules media files |
| Logs | `logs` | `logs/ecosystem.log*` files |
| System | all remaining tables: settings, users, roles, rules, notifications, widgets, plugins, storages, etc. | none |

Every database table belongs to exactly one component; the "System" component
collects everything not assigned to domain components. Therefore the "Full"
preset always covers the entire database. If a file matches several components,
it is stored once in the archive.

## Format and compression {#format}

A backup file is a streaming archive `*.bck.zst`:

```text
backups/<year>/<month>/<id>-<YYYYMMDD-HHMMSS>.bck.zst
```

The zstd stream contains sequential entries:

- `manifest.json` — format version, time, `preset`, component selection, table and file lists, Alembic revision;
- `database/dump.sql` — PostgreSQL plain SQL dump (`pg_dump --format=plain`), full or `--data-only` for a custom selection;
- `files/...` — selected files.

zstd compression is streaming; the level is set on manual run or in the schedule
(1–19, default 3). SHA-256 checksum and size are calculated during the write and
saved in the history.

The schema-and-data `pg_dump` mode is used for the "Full" preset; custom data
selection uses `--data-only` for the selected tables. Therefore partial database
restore is performed into the existing application schema and requires a
compatible migration version.

::: info No temporary files

The archive is written directly to the target storage: Local/NFS use a `.part`
file next to the target followed by a rename, S3 uses multipart upload and
FTP/FTPS uses streaming `STOR`. No temporary archive is created on the host disk;
only space in the target storage is required.

:::

## Runs and schedules {#schedules}

Backups are started manually from the UI or API and by schedules. On startup the
`backup` service reads enabled schedules from the `backup_schedules` table and
registers tasks in the scheduler.

Schedule parameters:

- name and enabled flag;
- target storage;
- preset (`full` or `custom`) and component selection (data/files);
- frequency: `MINUTE`, `HOUR`, `DAY`, `WEEK` or a weekday (`MONDAY`…`SUNDAY`);
- interval and `HH:MM` time for day, week and weekday runs;
- compression level;
- retention: how many latest successful backups and how many days to keep.

The scheduler task only enqueues a backup; archiving runs in a separate worker
thread. Only one backup or restore runs at a time: a manual run waits in the
queue while the worker is busy, and restore during an active task returns a
conflict. An active or queued backup can be cancelled — the stream is aborted,
the incomplete storage object is removed, and the record gets the `cancelled`
status. After a successful scheduled run, retention is applied to successful
backups of that schedule. On application restart, records left in
`pending`/`running` states are marked `failed` with an interruption error.

Missed runs during downtime are not caught up automatically.

## History and logs {#history}

The `backups` table stores:

- schedule and storage references, trigger (`manual`/`schedule`);
- preset and component selection;
- status: `pending`, `running`, `success`, `failed`, `cancelled`;
- file address in storage (`address`), size, SHA-256, duration, error;
- stats: number of files, total file size, number of tables;
- execution progress in `stats.progress`: phase (`collecting`, `dumping`, `files`, `finalizing`, `done`), processed files/bytes and percent (updated about once a second).

Additionally lifecycle events (`BACKUP_STARTED`, `BACKUP_COMPLETED`,
`BACKUP_FAILED`, `BACKUP_DELETED`, `RESTORE_STARTED`, `RESTORE_COMPLETED`,
`RESTORE_FAILED`) are written to the `logs` table through `Logger` with
`with_db=True` (`LoggerType.BACKUP`).

::: warning History is restored with the database

A full database dump includes the `logs` and `backups` tables. After restore,
backup history and logs roll back to the snapshot time. The restore completion
event itself is written after completion.

:::

## Restore {#restore}

Restore is started from the backup history and requires confirmation.

- The archive address is taken **only from the history record** (`storage_id` + `address`), not from an arbitrary client path.
- Storage availability is checked before restore, and the SHA-256 checksum is verified after the stream ends.
- **Files** are extracted as a stream and written to the paths from the manifest via a `<target>.restore-part` file with an atomic replace. Paths containing `..` are rejected.
- **Database** is restored in place through `psql -1` (single transaction): active database connections are terminated, `pg_dump` with `--clean --if-exists` recreates objects, and the application connection pool is disposed.
- Selected restore: a subset of components can be chosen. Partial database restore from a full dump is not supported — select either all data components or files only. For data-only dumps, tables of the selected components are cleared and reloaded; on a foreign key conflict the transaction is rolled back.

::: warning After database restore

Database restore overwrites current data in place. It is recommended to restart
the application afterwards; background services are not stopped during restore,
so short database request errors are possible.

:::

## Download {#download}

The archive can be downloaded in full or in chunks via HTTP `Range` (`206
Partial Content`, `Accept-Ranges`, `Content-Range`) or with `offset` and `limit`
parameters. The default chunk size is set by `BACKUP_CHUNK_SIZE` (4 MiB).
Authorization uses the regular Bearer token in the `Authorization` header. In
the web UI download is performed in 2 MiB chunks with a progress indicator and
final file assembly in the browser.

## Requirements and settings {#requirements}

- `pg_dump` and `psql` must be available to the backend, with a version not
  older than the PostgreSQL server. The backend Docker image installs
  `postgresql-client` in `Dockerfile`; for native runs set the paths in
  `env_config/.env`:

```ini
BACKUP_PG_DUMP_PATH=pg_dump
BACKUP_PSQL_PATH=psql
BACKUP_CHUNK_SIZE=4194304
```

- The target storage must be active and have the `backup` role. A storage cannot
  be deleted while schedules, backup history or cameras reference it.
- Backup files are accessible only through authorized API methods; the archive
  itself is not encrypted internally, so the storage must be protected at the
  infrastructure level.
- The storage driver must support the streaming interface (implemented for
  Local/NFS, S3 and FTP/FTPS).

## API {#api}

| Method and path | Purpose |
| --- | --- |
| `GET /api/backups/components` | component registry and capabilities |
| `GET /api/backups/schedules` | list schedules |
| `POST /api/backups/schedules` | create a schedule |
| `PUT /api/backups/schedules/{id}` | update a schedule |
| `DELETE /api/backups/schedules/{id}` | delete a schedule |
| `POST /api/backups` | start a manual backup |
| `GET /api/backups` | backup history with pagination |
| `GET /api/backups/{id}` | record details |
| `DELETE /api/backups/{id}` | delete a record and file |
| `POST /api/backups/{id}/cancel` | cancel an active or queued backup |
| `GET/HEAD /api/backups/{id}/download` | download the file or a chunk (`Range`/`offset`/`limit`) |
| `POST /api/backups/{id}/restore` | restore a backup (`confirm: true`, optional `selection`) |

## Web UI {#ui}

The "Settings → Backup and restore" section contains:

- the schedule list with toggle, edit and delete actions;
- manual backup creation with storage, preset and component selection;
- backup history with statuses, execution progress and auto-refresh of active jobs;
- cancellation of an active or queued backup;
- download with progress, restore with confirmation and delete.

## Limitations {#limits}

- There are no incremental or differential backups — full backups only.
- Database and file snapshots are not one transaction: files may change during the dump.
- Partial database restore is limited to selecting all data components or files only.
- Database restore is performed in place and does not replace full infrastructure rollback; restarting the application afterwards is recommended.
- For storage details see [Storages](/docs/ecosystem/storages/) (in Russian), for deployment see [Server deployment](/docs/ecosystem/deployment/) (in Russian).

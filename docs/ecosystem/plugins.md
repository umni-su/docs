---
title: Плагины
sidebar_label: Плагины
sidebar_position: 7
description: "Плагины UMNI Ecosystem: установка из ZIP и магазина, SDK, отдельный процесс-хост, манифест и удаление данных."
---

# Плагины {#plugins}

Экосистема поддерживает два вида плагинов:

- **Core-плагины** (`plugins/core/`) — поставляются вместе с backend, например
  `umni_devices`. Они доверенные и работают в основном процессе.
- **Пользовательские плагины** (`plugins/custom/`) — устанавливаются из ZIP или
  из официального магазина. Каждый плагин работает в отдельном процессе-воркере
  на своём виртуальном окружении и общается с backend только через SDK.

## Установка плагинов {#install}

В разделе «Плагины» веб-интерфейса доступны вкладки:

- **Установленные** — включение/выключение, настройка, удаление;
- **Магазин** — каталог официального репозитория с поиском, описанием и превью.

Устанавливать, обновлять и удалять плагины может только администратор
(`is_superuser`). Доступные способы установки:

- кнопка **«Установить из ZIP»** в интерфейсе — архив загружается в
  `POST /api/plugins/upload`;
- установка из магазина — `POST /api/plugins/store/{id}/install`;
- переустановка локальной папки `plugins/custom/<id>` —
  `POST /api/plugins/{name}/install`.

Перед установкой ZIP проверяется:

- размер архива и распакованного содержимого, число файлов (защита от zip-bomb);
- запрет абсолютных путей, `..`, символических ссылок и зашифрованных архивов;
- структура: один плагин с `plugin.json` в корне или в единственной корневой
  папке;
- синтаксис всех `.py`-файлов;
- импорт плагина и класс-наследник `BasePlugin` в отдельном процессе (preflight);
- совместимость `api_version` с версией SDK backend.

Новая версия ставится атомарно: старая папка и окружение сохраняются в
`plugins/.backup/`, при ошибке запуска обновление откатывается. Окружения
плагинов лежат в `plugins/.envs/<id>`, временные файлы — в `plugins/.staging/`.
Зависимости из `requirements.txt` устанавливаются во время установки/обновления,
а не при старте приложения.

## Формат плагина {#manifest}

```text
plugins/custom/<plugin_id>/
  plugin.json
  <plugin_id>_plugin.py
  classes/ models/ ...   # код плагина, относительные импорты
  requirements.txt       # опционально
  logo.png               # опционально
  l10n/                  # опционально
```

Пример `plugin.json`:

```json
{
  "schema": 1,
  "id": "tuya",
  "display_name": "Tuya",
  "version": "1.0.0",
  "description": "Tuya integration for UMNI Server",
  "author": "Mikhail Sazanov",
  "url": "https://sazanof.ru",
  "entrypoint": "tuya_plugin.py:TuyaPlugin",
  "api_version": 1,
  "requirements": "requirements.txt",
  "tags": ["integration", "tuya"]
}
```

- `id` — `^[a-z][a-z0-9_]*$`, должен совпадать с именем папки;
- `entrypoint` — `file.py:ClassName`;
- `api_version` — версия контракта SDK (`PLUGIN_API_VERSION`).

## SDK и контракт плагина {#sdk}

SDK находится в backend-репозитории в папке `sdk/` и устанавливается в
окружение разработки командой:

```bash
pip install -e ../umni-ecosystem-backend/sdk
```

В рантайме worker получает актуальный SDK по `PYTHONPATH`, поэтому версия SDK
всегда соответствует backend.

Минимальный плагин:

```python
from umni_plugin_sdk import BasePlugin, BasePluginConfig, SensorDTO


class MyPluginConfig(BasePluginConfig):
    interval: int = 60


class MyPlugin(BasePlugin):
    config_class = MyPluginConfig

    def execute(self, data=None):
        while self._is_running:
            ...

    def set_sensor_value(self, sensor: SensorDTO, value) -> bool:
        return False
```

Плагин не импортирует `classes.*`, `entities.*`, `database.*` и другие
внутренности backend. Вместо этого `self.client` предоставляет RPC-методы:

- устройства: `get_device_by_external_id`, `get_plugin_devices`,
  `update_device_meta`, `save_network_interface`;
- статус: `set_online`, `set_offline`;
- сенсоры: `update_sensor_value`, `upsert_sensor`, `remove_sensors`;
- секреты: `encrypt`, `decrypt`;
- логи и переводы.

Конфигурация описывается pydantic-моделью; поля с
`json_schema_extra={"sensitive": True}` хранятся в БД в зашифрованном виде,
а в воркер передаются расшифрованными.

## Изоляция и отказоустойчивость {#isolation}

Каждый пользовательский плагин запускается отдельным процессом-воркером
(модуль `umni_plugin_sdk.worker`). Backend — супервизор:

- проверяет handshake и версию SDK;
- держит RPC-таймауты и heartbeat-вызовы;
- при падении воркера помечает плагин статусом `error` с текстом ошибки и
  переводит его в выключенное состояние, не роняя backend;
- при остановке корректно завершает воркер, затем при необходимости убивает
  процесс.

Это защита от падений и зависаний, но **не песочница безопасности**: плагин
выполняется под тем же пользователем ОС, что и backend. Устанавливайте только
доверенный код — из официального магазина или собственные ZIP-архивы.

## Магазин и репозиторий плагинов {#store}

Официальный репозиторий плагинов:
[umni-su/umni-ecosystem-plugins](https://github.com/umni-su/umni-ecosystem-plugins).

Каталог магазина — статический `index.json`, URL задаётся настройкой backend:

```env
PLUGIN_CATALOG_URL=https://raw.githubusercontent.com/umni-su/umni-ecosystem-plugins/main/index.json
PLUGIN_CATALOG_TTL=300
```

Индекс кэшируется в `plugins/.cache/index.json`; при недоступности сети
используется сохранённая копия. Для каждого плагина в индексе есть версии,
`api_version`, `download_url`, `sha256`, превью и описание. Скачанный архив
проверяется по SHA-256 и проходит тот же путь установки, что и локальный ZIP.

Репозиторий плагинов — отдельное монорепо (`plugins/tuya`,
`plugins/simple_timer`). Релиз делается тегом `<id>-v<version>`: GitHub Actions
собирает ZIP, публикует его в Releases и обновляет `index.json` в `main`.
Подробности для разработчиков — в
[README репозитория плагинов](https://github.com/umni-su/umni-ecosystem-plugins).

## Удаление плагинов {#uninstall}

Есть два режима удаления:

- **Удалить плагин (данные сохранить)** — `DELETE /api/plugins/{id}` без
  параметров. Удаляются файлы плагина и его окружение, запись в БД остаётся с
  `installed=false`, сохраняются настройки, устройства, сенсоры и виджеты.
  После переустановки плагина с тем же `id` данные подхватываются.
- **Удалить плагин и все данные** — `DELETE /api/plugins/{id}?purge=true`.
  Удаляются файлы, окружение и запись плагина. Если к плагину привязаны
  устройства, операция блокируется с сообщением: сначала нужно отключить
  правила и удалить связанные устройства.

Обновление и переустановка не требуют удаления: файлы заменяются атомарно с
сохранением конфигурации и запущенного состояния.

## API {#api}

Основные маршруты (все требуют авторизации, изменяющие — прав администратора):

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/api/plugins` | Установленные плагины |
| `GET` | `/api/plugins/store` | Каталог магазина |
| `POST` | `/api/plugins/store/refresh` | Обновить каталог |
| `POST` | `/api/plugins/store/{id}/install` | Установить/обновить из магазина |
| `POST` | `/api/plugins/upload` | Установить из ZIP |
| `POST` | `/api/plugins/{id}/toggle` | Включить/выключить |
| `GET`/`POST` | `/api/plugins/{id}/schema` | Схема и сохранение конфигурации |
| `DELETE` | `/api/plugins/{id}?purge=` | Удалить плагин |

В production миграции применяются при `APP_MODE=production`; для новой схемы
плагинов добавлена миграция с полями `installed`, `source`, `source_url`,
`api_version`, `requirements_hash`.

---
title: Плагины
sidebar_label: Плагины
sidebar_position: 7
description: "Плагины UMNI Ecosystem: архитектура, установка из ZIP и магазина, SDK и разработка, манифест, жизненный цикл, удаление данных и API."
---

# Плагины {#plugins}

Плагины расширяют возможности UMNI Ecosystem новыми интеграциями и устройствами.
Экосистема поддерживает два вида плагинов:

- **Core-плагины** (`plugins/core/`) — поставляются вместе с backend, например
  `umni_devices`. Они доверенные и работают в основном процессе.
- **Пользовательские плагины** (`plugins/custom/`) — устанавливаются из ZIP или
  из официального магазина. Каждый пользовательский плагин работает в отдельном
  процессе-воркере, на своём виртуальном окружении, и общается с backend только
  через SDK.

## Как это устроено {#architecture}

```text
┌───────────────────────── backend ─────────────────────────┐
│  PluginsService                                            │
│    ├─ читает plugin.json и синхронизирует таблицу plugins  │
│    ├─ управляет установкой, обновлением и удалением        │
│    ├─ запускает PluginHost (супервизор воркера)            │
│    └─ проксирует вызовы плагина (scan, set_sensor_value)   │
│                                                            │
│  SdkBridge ← JSON-RPC (localhost, токен) → PluginHost      │
└──────────────────────────────────┬─────────────────────────┘
                                   │ TCP 127.0.0.1
                      ┌────────────┴─────────────┐
                      │  worker плагина           │
                      │  (venv плагина)           │
                      │    umni_plugin_sdk.worker │
                      │    класс BasePlugin       │
                      │    код плагина + зависимости │
                      └───────────────────────────┘
```

Основные компоненты:

| Компонент | Где находится | Назначение |
| --- | --- | --- |
| SDK | `sdk/umni_plugin_sdk` | Контракт плагина, DTO, RPC-клиент, worker, preflight |
| PluginsService | `services/plugins/plugins_service.py` | Жизненный цикл, установка, запуск, удаление |
| PluginHost | `services/plugins/host.py` | Запуск процесса-воркера, RPC, таймауты, перезапуск |
| SdkBridge | `services/plugins/sdk_bridge.py` | Обработка запросов плагина к backend (устройства, сенсоры, логи) |
| Installer | `services/plugins/installer.py` | Безопасная распаковка ZIP, venv, preflight |
| CatalogService | `services/plugins/catalog.py` | Каталог магазина, кэш, скачивание и SHA-256 |

### Изоляция и статусы {#isolation}

Backend запускает для каждого custom-плагина отдельный процесс:

- воркер получает актуальный SDK через `PYTHONPATH`;
- зависимости плагина устанавливаются в `plugins/.envs/<id>`;
- обмен идёт по JSON-RPC через локальный TCP-сокет с одноразовым токеном;
- backend проверяет handshake, `api_version` и следит за временем вызова;
- при падении воркера плагин получает `status=error` и `error_message`,
  переводится в выключенное состояние, а backend продолжает работу;
- при плановой остановке воркер корректно завершает плагин и процесс.

Статусы плагина в таблице `plugins`:

| Статус | Значение |
| --- | --- |
| `not_installed` | Файлы плагина удалены, данные и настройки сохранены |
| `stopped` | Установлен, но не запущен |
| `running` | Работает в процессе-воркере |
| `error` | Ошибка загрузки, запуска или неожиданное завершение воркера |

::: warning Важно про безопасность

Изоляция процессов защищает backend от падений, зависаний и утечек состояния
плагина, но **не является песочницей безопасности**. Плагин выполняется под тем
же пользователем ОС, что и backend, и может обращаться к файлам и сети.
Устанавливайте только доверенный код: из официального магазина или собственные
архивы.

:::

## Установка и управление в интерфейсе {#ui}

Раздел **«Плагины»** веб-интерфейса содержит две вкладки:

- **Установленные** — карточки плагинов со статусом, версией, автором,
  описанием и ошибкой (если есть). Доступны действия:
  - включить/выключить плагин;
  - открыть настройки (схема конфигурации строится по pydantic-модели);
  - открыть **README** в модальном окне (Markdown поддерживается);
  - удалить плагин с сохранением данных или удалить плагин и все данные;
  - перейти по ссылке на сайт автора/плагина.
- **Магазин** — каталог официального репозитория:
  - поиск по названию, описанию, автору и тегам;
  - карточки с иконкой, версией, тегами и признаком доступного обновления;
  - окно деталей с описанием/README в Markdown и скриншотами;
  - установка и обновление плагина.

Кнопка **«Установить из ZIP»** загружает локальный архив плагина. Устанавливать,
обновлять, включать, настраивать и удалять плагины может только администратор
(`is_superuser`).

## Формат плагина {#manifest}

Структура пользовательского плагина:

```text
plugins/custom/<plugin_id>/
  plugin.json            # обязательно: манифест плагина
  <plugin_id>_plugin.py  # точка входа (может быть любое имя из entrypoint)
  classes/               # код плагина, относительные импорты
  models/
  requirements.txt       # опционально: зависимости pip
  logo.png               # опционально: логотип для UI
  README.md              # опционально: описание для окна README
  l10n/                  # опционально: переводы gettext (.po/.mo)
```

### Манифест `plugin.json` {#manifest-fields}

Пример:

```json
{
  "schema": 1,
  "id": "tuya",
  "display_name": "Tuya",
  "version": "1.0.0",
  "description": "Tuya integration for UMNI Server",
  "author": "Mikhail Sazanov",
  "url": "https://sazanof.ru",
  "homepage": "https://sazanof.ru",
  "repository": "https://github.com/umni-su/umni-ecosystem-plugins",
  "license": "AGPL-3.0",
  "entrypoint": "tuya_plugin.py:TuyaPlugin",
  "api_version": 1,
  "requirements": "requirements.txt",
  "tags": ["integration", "tuya"],
  "icon": "logo.png",
  "screenshots": ["preview/1.png"]
}
```

| Поле | Обязательно | Описание |
| --- | --- | --- |
| `schema` | нет | Версия формата манифеста, сейчас `1` |
| `id` | да | Уникальный ID: `^[a-z][a-z0-9_]*$`, совпадает с именем папки |
| `display_name` | да | Название в интерфейсе |
| `version` | да | Версия плагина (semver, например `1.0.0`) |
| `description` | нет | Краткое описание |
| `author` | нет | Автор |
| `url`, `homepage`, `repository`, `license` | нет | Ссылки и лицензия |
| `entrypoint` | да | Точка входа в формате `file.py:ClassName` |
| `api_version` | да | Версия контракта SDK; должна совпадать с версией backend |
| `min_ecosystem_version` | нет | Метаданные совместимости для каталога |
| `requirements` | нет | Путь к `requirements.txt` внутри плагина |
| `tags` | нет | Теги для поиска в магазине |
| `icon` | нет | Иконка (по умолчанию `logo.png`) |
| `screenshots` | нет | Список скриншотов для карточки магазина |

Ограничения `id`: нельзя использовать зарезервированные имена `core`, `custom`,
`template`, `default`, имена модулей стандартной библиотеки Python и имена,
занятые core-плагинами.

Класс из `entrypoint` должен быть подклассом `umni_plugin_sdk.BasePlugin`.
Имя класса не обязано совпадать с именем папки — оно берётся из манифеста.

### Core-плагины и legacy-формат {#core-plugins}

Core-плагины в `plugins/core/` загружаются в основном процессе backend и
используют внутренние модули (`classes.*`, `models.*`, `repositories.*`).
Для них действует старый формат:

```text
plugins/core/<name>/
  <name>_plugin.py
  <name>_config.json   # author, url, name, display_name, version, description
```

Новые интеграции следует писать только как custom-плагины на SDK: это позволит
обновлять их без пересборки backend и не зависеть от его внутренних классов.

## SDK и разработка плагина {#sdk}

### Установка SDK для разработки {#sdk-install}

SDK лежит в репозитории backend в папке `sdk/` и является обычным Python-пакетом:

```bash
pip install -e ../umni-ecosystem-backend/sdk
```

Это даёт автодополнение и типы в IDE. В рантайме backend сам передаёт воркеру
актуальную версию SDK через `PYTHONPATH`, поэтому плагин не должен включать SDK
в свой ZIP-архив.

### Минимальный плагин {#sdk-example}

```python
from typing import Any, Dict

from umni_plugin_sdk import BasePlugin, BasePluginConfig, Logger, SensorDTO


class MyPluginConfig(BasePluginConfig):
    interval: int = 60
    enabled: bool = True


class MyPlugin(BasePlugin):
    config_class = MyPluginConfig

    def execute(self, data: Dict[str, Any] = None) -> Any:
        """Фоновая задача. Запускается в потоке после on_start()."""
        while self._is_running:
            Logger.debug(f"{self.name}: tick, interval={self.config.interval}")
            self._stop_wait()

    def _stop_wait(self):
        # Пример ожидания с быстрой реакцией на остановку:
        import time
        for _ in range(self.config.interval):
            if not self._is_running:
                return
            time.sleep(1)

    def set_sensor_value(self, sensor: SensorDTO, value: Any) -> bool:
        """Команда из UI/правил на изменение сенсора."""
        return False

    def locate(self, external_id: str) -> bool:
        """Опционально: поиск/подсветка устройства."""
        return False
```

Что делает базовый класс:

- `BasePlugin.__init__(config, client)` валидирует конфигурацию через
  `config_class` и сохраняет RPC-клиент в `self.client`;
- `on_start()` выставляет `self._is_running = True` и запускает `execute()` в
  отдельном daemon-потоке;
- `on_stop()` выставляет `self._is_running = False`; переопределяйте его с
  вызовом `super().on_stop()`, если нужно остановить свои потоки/сокеты;
- `join_worker(timeout)` ждёт завершения потока `execute()`;
- `name` — ID плагина, `config` — валидированный экземпляр `config_class`.

Методы `execute` и `set_sensor_value` обязательны (абстрактные). Методы
`scan_devices()` (по умолчанию возвращает `[]`) и `locate()` (возвращает
`False`) переопределяются при необходимости.

::: info Dashboard-виджеты

В SDK `api_version=1` метод `get_widget_providers()` присутствует для
совместимости, но провайдеры виджетов из пользовательских воркеров пока не
передаются в backend. Виджеты дашборда сейчас поддерживаются для core-плагинов,
работающих в основном процессе.

:::

### Конфигурация и UI-схема {#config}

Конфигурация описывается pydantic-моделью, наследующей `BasePluginConfig`.
Backend получает из неё JSON-схему для формы настроек в интерфейсе.

Пример:

```python
from pydantic import Field
from umni_plugin_sdk import BasePluginConfig, _


class MyConfig(BasePluginConfig):
    region: str = Field("eu", description="Регион API")
    interval: int = Field(60, ge=10, le=3600, description="Интервал опроса, сек")
    enabled: bool = Field(True, description="Включить синхронизацию")
    token: str = Field(
        None,
        description="API token",
        json_schema_extra={"sensitive": True, "sensitive_type": "token"},
    )

    def __init__(self, **data):
        super().__init__(**data)
        self.model_fields["region"].description = _("Region")
        self.model_fields["interval"].description = _("Poll interval (seconds)")
```

Правила:

- `str` отображается как текстовое поле, `int`/`float` — как число (с учётом
  `ge`/`le`), `bool` — как чекбокс, `Enum` — как выпадающий список;
- для чувствительных полей добавляйте
  `json_schema_extra={"sensitive": True, "sensitive_type": "token"}`;
- чувствительные значения шифруются в БД при сохранении, в интерфейсе
  показываются как пароль, а воркер получает их уже расшифрованными при старте;
- если пользователь не менял чувствительное поле, frontend присылает прежнее
  значение или маску `********`, backend сохраняет прежний шифртекст;
- валидация конфигурации выполняется в воркере через `config_class.model_validate`.

### RPC-клиент `self.client` {#client}

Плагин не открывает сессию БД и не импортирует внутренние модули backend.
Все операции идут через `self.client` (`umni_plugin_sdk.PluginClient`).

**Устройства и сенсоры:**

| Метод | Возвращает | Назначение |
| --- | --- | --- |
| `get_device_by_external_id(external_id)` | `DeviceDTO \| None` | Устройство плагина по его ID в интеграции |
| `get_plugin_devices()` | `list[DeviceDTO]` | Все устройства, привязанные к этому плагину |
| `update_device_meta(device_id, meta)` | `bool` | Обновить `meta` устройства (словарь целиком) |
| `save_network_interface(device_id, name="wifi", mac=None, ip=None, mask="", gw="")` | `bool` | Сохранить/обновить сетевой интерфейс устройства |
| `set_online(external_id)` / `set_offline(external_id)` | `bool` | Обновить статус online/offline |
| `update_sensor_value(sensor_id, value)` | `bool` | Записать значение сенсора (с историей и событиями) |
| `upsert_sensor(device_id, sensor)` | `dict \| None` | Создать/обновить сенсор устройства |
| `remove_sensors(device_id, capabilities=None, prefixes=None)` | `int` | Удалить сенсоры по точным capability или префиксам |

Формат словаря `sensor` для `upsert_sensor`:

```python
{
    "type": 201,                    # значение DeviceSensorTypeEnum
    "capability": "temp_current",
    "identifier": "temp_current",
    "name": "Температура",
    "visible_name": "Температура",
    "unit": "°C",
    "icon": "mdi-thermometer",
    "options": {"dpid": 1, "dp_type": "Value", "scale": 1},
    "role": "temperature",
    "active": True,
}
```

**Секреты, логи, переводы:**

| Метод | Назначение |
| --- | --- |
| `encrypt(value)` / `decrypt(value)` | Шифрование/расшифровка строк через ключ backend (например, `local_key` в `meta` устройства) |
| `log(level, message)` | Отправить запись в лог backend (`debug`, `info`, `warning`, `error`) |
| `translate(message, **kwargs)` | Перевод строки через `l10n` плагина |
| `call(method, params, timeout=None)` | Низкоуровневый RPC-вызов при необходимости |

DTO из `umni_plugin_sdk`:

- `DeviceDTO` — `id`, `name`, `title`, `external_id`, `type`, `online`,
  `plugin_id`, `capabilities`, `meta`, `sensors`;
- `SensorDTO` — `id`, `device_id`, `type` (`DeviceSensorTypeEnum`), `capability`,
  `identifier`, `active`, `role`, `name`, `visible_name`, `options`, `value`,
  `unit`, `icon`, `last_sync`, `device`;
- `DeviceScanDTO` — результат `scan_devices()`:
  `external_id`, `name`, `type`, `capabilities`, `networks`, `ip`, `port`,
  `extra`, `title`, `auth_state`;
- `NetworkDTO` — `device_id`, `name`, `mac`, `ip`, `mask`, `gw`.

### Сканирование и регистрация устройств {#scan}

Типовой сценарий подключения устройств:

1. Пользователь нажимает «Поиск устройств» в интерфейсе плагина.
2. Backend вызывает `scan_devices()` запущенного плагина через RPC.
3. Плагин возвращает список `DeviceScanDTO`.
4. Backend кэширует результаты на 5 минут и проверяет, какие устройства уже
   зарегистрированы.
5. Пользователь выбирает устройство, backend регистрирует его через
   `POST /api/plugins/{id}/devices` с `external_id`.
6. Для устройства создаётся запись в `devices`, привязанная к `plugin_id`.
7. Плагин через `upsert_sensor()` создаёт сенсоры устройства, а через
   `update_sensor_value()` обновляет их значения.

Пример `scan_devices`:

```python
from umni_plugin_sdk import DeviceScanDTO


def scan_devices(self):
    found = []
    for item in self._discover():
        found.append(
            DeviceScanDTO(
                external_id=item["id"],
                name=item.get("name") or item["id"],
                type=item.get("type"),
                ip=item.get("ip"),
                extra={"model": item.get("model")},
            )
        )
    return found
```

### Управление устройствами {#control}

Когда пользователь меняет сенсор в UI, срабатывает правило или вызывается
`POST /api/plugins/{id}/execute`, backend вызывает соответствующий метод
плагина через proxy-объект:

- `set_sensor_value(sensor: SensorDTO, value)` — отправить команду устройству;
  возвращает `True` при успехе;
- `locate(external_id)` — найти/подсветить устройство, вернуть `True`/`False`;
- `execute(data)` — ручной запуск (для плагинов с фоновой задачей обычно не
  требуется; `on_start` уже запускает `execute` в потоке);
- `cleanup_sensors()` — опциональный метод, доступный через
  `POST /api/plugins/{id}/sensors/cleanup`.

### Переводы (l10n) {#l10n}

Плагин может содержать каталог `l10n/` в формате gettext:

```text
l10n/
  templates/messages.pot
  en/LC_MESSAGES/messages.po
  en/LC_MESSAGES/messages.mo
  ru/LC_MESSAGES/messages.po
  ru/LC_MESSAGES/messages.mo
```

В коде используйте:

```python
from umni_plugin_sdk import _


class MyPlugin(BasePlugin):
    def on_start(self, data=None):
        super().on_start(data)
        Logger.info(_("Plugin started"))
```

Важно: в рантайме SDK читает скомпилированные `.mo` файлы. После правки
`.po` обязательно компилируйте их (`pybabel compile -d l10n -D messages`) и
включайте `.mo` в архив плагина/репозиторий.

### Пример официального плагина Tuya {#tuya-example}

`plugins/tuya` в репозитории плагинов — пример полноценной интеграции:

- `tuya_plugin.py:TuyaPlugin` — точка входа;
- `requirements.txt` с `tinytuya` устанавливается в отдельное окружение
  плагина;
- код разбит на `classes/` и `models/` и использует относительные импорты;
- подключение к Tuya Cloud и LAN-мониторинг работают в потоках плагина;
- `key` и `secret` — sensitive-поля конфигурации, backend шифрует их в БД;
- `local_key` устройства хранится в `meta` в зашифрованном виде через
  `self.client.encrypt/decrypt`;
- сканирование возвращает `DeviceScanDTO`, синхронизация сенсоров использует
  `self.client.upsert_sensor()`, обновление значений —
  `self.client.update_sensor_value()`;
- для управления online/offline используются `set_online()` / `set_offline()`.

### Локальная разработка {#local-dev}

Официальные плагины разрабатываются в отдельном репозитории:

```text
C:\Develop\UMNI\Ecosystem\umni-ecosystem-plugins\
  plugins/
    tuya/
    simple_timer/
  scripts/release_plugin.py
  index.json
```

Порядок работы:

1. Склонировать репозиторий плагинов рядом с backend.
2. Разместить разрабатываемый плагин в `plugins/custom/<id>` backend
   (папка `custom` в `.gitignore`; можно копировать или сделать junction/симлинк).
3. Установить SDK в окружение разработки плагина:
   ```bash
   pip install -e ../umni-ecosystem-backend/sdk
   ```
4. Включить плагин в интерфейсе. Backend создаст окружение
   `plugins/.envs/<id>`, установит `requirements.txt` и выполнит preflight.
5. Для проверки без запуска backend можно использовать preflight вручную:
   ```bash
   $env:PYTHONPATH = "<backend>\sdk"
   .\plugins\.envs\<id>\Scripts\python.exe -m umni_plugin_sdk.preflight `
     --plugin-dir plugins\custom\<id> `
     --plugin-id <id> `
     --entry file.py:ClassName `
     --language ru
   ```
6. После изменения зависимостей удалите окружение плагина или используйте
   переустановку: `POST /api/plugins/{name}/reinstall` (с `force` окружение
   пересоздаётся).

Правила разработки:

- используйте относительные импорты внутри плагина
  (`from .classes.client import Client`);
- не импортируйте `classes.*`, `entities.*`, `repositories.*`, `database.*`
  и `plugins.base_plugin` — это внутренние детали backend;
- не рассчитывайте на конкретную версию pydantic/библиотек backend, если
  зависимость нужна плагину — укажите её в `requirements.txt`;
- фоновые потоки создавайте с `daemon=True` и корректно останавливайте их в
  `on_stop()`, чтобы воркер завершался быстро;
- не блокируйте выполнение на длительный срок в `scan_devices()` без таймаута;
  backend ожидает ответ с ограничением по времени.

## Установка из ZIP {#zip-install}

Архив загружается через `POST /api/plugins/upload` кнопкой «Установить из ZIP»
или ставится из локальной папки. Перед установкой выполняются проверки:

| Проверка | Ограничение / правило |
| --- | --- |
| Размер архива | до 50 МБ |
| Распакованный размер | до 100 МБ |
| Размер одного файла | до 20 МБ |
| Количество файлов | до 2000 |
| Пути в архиве | запрещены абсолютные пути, `..`, диски, NUL |
| Ссылки | символические ссылки запрещены |
| Шифрование | зашифрованные ZIP запрещены |
| Мусор | пропускаются `__MACOSX`, `__pycache__`, `.venv`, `.git`, `.idea`, `.DS_Store` |
| Структура | один плагин: `plugin.json` в корне или в единственной корневой папке |
| Манифест | валидный `plugin.json`, `id` совпадает с именем папки после установки |
| Python | синтаксическая проверка всех `.py` файлов через `ast.parse` |
| Preflight | импорт плагина и проверка класса `BasePlugin` в отдельном процессе |
| Совместимость | `api_version` должен совпадать с `PLUGIN_API_VERSION` backend |

Шаги установки:

1. Архив распаковывается в `plugins/.staging/<uuid>/` (не в `custom`).
2. Для плагина создаётся новое окружение в `plugins/.envs/` и устанавливаются
   зависимости из `requirements.txt` (таймаут 300 секунд).
3. Запускается preflight в окружении плагина с таймаутом 60 секунд.
4. Если плагин уже установлен, его папка и окружение сохраняются в
   `plugins/.backup/`; новая версия переносится в `plugins/custom/<id>`.
5. Обновляется запись в БД; конфигурация плагина сохраняется.
6. Если плагин был активен, он запускается в новом воркере. При ошибке запуска
   обновление откатывается: возвращаются старая папка, окружение и запись БД.
7. Новый плагин устанавливается выключенным (`active=false`), после настройки
   его нужно включить вручную.

После успешной установки временные файлы и бэкапы удаляются.

## Магазин и репозиторий плагинов {#store}

Официальный репозиторий:
[umni-su/umni-ecosystem-plugins](https://github.com/umni-su/umni-ecosystem-plugins).

### Как работает магазин {#store-how}

Магазин не требует отдельного сервера: каталог — статический `index.json`,
который backend скачивает по URL из настройки `PLUGIN_CATALOG_URL`:

```env
PLUGIN_CATALOG_URL=https://raw.githubusercontent.com/umni-su/umni-ecosystem-plugins/main/index.json
PLUGIN_CATALOG_TTL=300
```

- индекс кэшируется в `plugins/.cache/index.json`;
- при недоступности сети используется кэшированная копия;
- `PLUGIN_CATALOG_TTL` задаёт время жизни кэша в секундах;
- скачанный ZIP проверяется по `sha256` из индекса и проходит тот же путь
  установки, что и локальный архив;
- для установки из магазина сохраняются `source=store` и `source_url`.

Пример `index.json`:

```json
{
  "schema": 1,
  "generated_at": "2026-12-17T00:00:00+00:00",
  "plugins": [
    {
      "id": "tuya",
      "display_name": "Tuya",
      "summary": "Tuya integration for UMNI Server",
      "description": "# Tuya Plugin\n...",
      "author": "Mikhail Sazanov",
      "homepage": "https://sazanof.ru",
      "repository": "https://github.com/umni-su/umni-ecosystem-plugins/tree/main/plugins/tuya",
      "icon_url": "https://raw.githubusercontent.com/umni-su/umni-ecosystem-plugins/main/plugins/tuya/logo.png",
      "screenshots": [],
      "tags": ["integration", "tuya"],
      "versions": [
        {
          "version": "1.0.0",
          "api_version": 1,
          "min_ecosystem_version": null,
          "download_url": "https://github.com/umni-su/umni-ecosystem-plugins/releases/download/tuya-v1.0.0/tuya-1.0.0.zip",
          "sha256": "…",
          "size": 12345,
          "published_at": "2026-12-17T00:00:00+00:00",
          "changelog": "Версия 1.0.0"
        }
      ]
    }
  ]
}
```

Поле `description` в индексе — это содержимое `README.md` плагина; оно
отображается в окне деталей магазина как Markdown.

### Релиз плагина {#release}

Репозиторий плагинов — отдельное монорепо. Релиз выполняется тегом
`<plugin_id>-v<version>` (версия должна совпадать с `plugin.json`):

```bash
git tag tuya-v1.0.0
git push origin tuya-v1.0.0
```

GitHub Actions (`.github/workflows/release.yml`) автоматически:

1. собирает `dist/<plugin_id>-<version>.zip` (без `tests`, `.venv`,
   `__pycache__`, `.git`, `.idea`, `.DS_Store`);
2. считает `sha256` и размер архива;
3. публикует ZIP в GitHub Release;
4. обновляет `index.json` в ветке `main` (метаданные плагина, версия, ссылка,
   `sha256`, `published_at`, `changelog`).

Локально собрать архив и обновить индекс:

```bash
python scripts/release_plugin.py tuya
```

После публикации тега нужно дождаться завершения Actions: `index.json` в
`main` обновится, и новая версия появится в магазине.

## Удаление и обновление {#uninstall}

Есть два режима удаления:

**1. Удалить плагин (данные сохранить)** — `DELETE /api/plugins/{id}` без
параметров:

- останавливает воркер;
- удаляет папку `plugins/custom/<id>` и окружение `plugins/.envs/<id>`;
- запись в БД остаётся с `installed=false`, `status=not_installed`;
- сохраняются `config`, устройства, сенсоры, привязки и виджеты;
- после повторной установки плагина с тем же `id` настройки и устройства
  подхватываются автоматически.

**2. Удалить плагин и все данные** — `DELETE /api/plugins/{id}?purge=true`:

- удаляет файлы, окружение и запись плагина из БД;
- если к плагину привязаны устройства, операция блокируется с сообщением:
  сначала нужно отключить правила и удалить связанные устройства;
- используется, когда плагин больше не нужен и его данные нужно очистить
  полностью.

Core-плагины удалять и отключать через API нельзя.

**Обновление и переустановка** не требуют удаления:

- `POST /api/plugins/store/{id}/install` — установка/обновление из магазина;
- `POST /api/plugins/{name}/reinstall` — переустановка локальной папки с
  пересозданием окружения;
- при обновлении активного плагина он автоматически перезапускается; при
  ошибке запуска выполняется откат на предыдущую версию.

## API {#api}

Все маршруты требуют авторизации (`Authorization: Bearer ...`). Изменяющие
операции дополнительно требуют прав администратора (`is_superuser`). В
примерах ниже пути указаны относительно `API_ROOT` (`/api`).

### Установленные плагины {#api-plugins}

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/plugins` | Список плагинов из БД (`PluginModel`) |
| `GET` | `/plugins/{plugin_id}` | Один плагин по ID |
| `GET` | `/plugins/{plugin_id}/status` | Статус рантайма (`running`/`stopped`) |
| `GET` | `/plugins/{plugin_name}/logo` | Логотип плагина или `default.png` |
| `GET` | `/plugins/{plugin_name}/readme` | Содержимое `README.md`: `{ "content": "..." }` |
| `GET` | `/plugins/available` | Найденные в `plugins/custom` плагины, ещё не установленные в БД |
| `POST` | `/plugins/{plugin_name}/install` | Установить/переустановить локальную папку (`force=true` пересоздаёт окружение) |
| `POST` | `/plugins/{plugin_name}/reinstall` | Переустановка локальной папки (синоним install с `force=true`) |
| `PATCH` | `/plugins/{plugin_id}` | Частичное обновление метаданных |
| `POST` | `/plugins/{plugin_id}/toggle` | Включить/выключить: `{ "active": true }` |
| `DELETE` | `/plugins/{plugin_id}?purge=false` | Удалить плагин (с сохранением данных или полностью) |
| `GET` | `/plugins/{plugin_id}/schema` | UI-схема конфигурации |
| `POST` | `/plugins/{plugin_id}/schema` | Сохранить конфигурацию: `{ "config": { "schema": {...} } }` |
| `POST` | `/plugins/{plugin_id}/execute` | Выполнить плагин вручную (не для core) |

### Устройства и сенсоры плагина {#api-devices}

| Метод | Путь | Назначение |
| --- | --- | --- |
| `POST` | `/plugins/{plugin_id}/scan` | Сканировать устройства плагином (кэш 5 минут) |
| `POST` | `/plugins/{plugin_id}/devices` | Зарегистрировать устройство из кэша: `{ "external_id": "..." }` |
| `POST` | `/plugins/{plugin_id}/sensors/cleanup` | Вызвать `cleanup_sensors()` плагина |

### Магазин {#api-store}

| Метод | Путь | Назначение |
| --- | --- | --- |
| `GET` | `/plugins/store` | Каталог магазина с признаками `installed`, `update_available` |
| `GET` | `/plugins/store?refresh=true` | Каталог с принудительным обновлением индекса |
| `POST` | `/plugins/store/refresh` | Обновить индекс и вернуть каталог |
| `GET` | `/plugins/store/{plugin_id}` | Один плагин из каталога |
| `POST` | `/plugins/store/{plugin_id}/install` | Установить/обновить версию (`?version=...`) |
| `POST` | `/plugins/upload` | Загрузить и установить ZIP (`multipart/form-data`, поле `file`) |

## База данных и файлы {#database}

Таблица `plugins` расширена полями:

| Поле | Назначение |
| --- | --- |
| `name` | ID плагина (совпадает с папкой) |
| `display_name`, `description`, `author`, `url` | Метаданные из манифеста |
| `version` | Версия плагина |
| `active` | Желаемое состояние: включён/выключен |
| `is_core` | Core-плагин |
| `installed` | Файлы плагина установлены |
| `source` | Источник: `core`, `local`, `store`, `url` |
| `source_url` | URL/источник установки |
| `api_version` | Версия SDK, с которой установлен плагин |
| `requirements_hash` | SHA-256 `requirements.txt` на момент установки |
| `status` | `not_installed`, `stopped`, `running`, `error` |
| `error_message` | Текст последней ошибки загрузки/запуска/воркера |
| `config` | Сохранённая конфигурация (sensitive-поля зашифрованы) |

Миграция: `database/migrations/versions/2026_12_17_1800-b7c8d9e0f1a2_add_plugin_installation_fields.py`.
В production миграции выполняются при старте (`APP_MODE=production`).

Файлы и каталоги:

```text
plugins/
  core/               # core-плагины (в git)
  custom/             # пользовательские плагины (в .gitignore)
  .envs/<id>/         # виртуальные окружения плагинов
  .staging/           # временная распаковка и загрузки
  .backup/            # бэкапы при обновлении
  .cache/             # кэш каталога магазина
```

Логи плагинов пишутся в общий `logs/ecosystem.log` с типом `PLUGINS`;
сообщения воркера помечаются префиксом `[plugin:<id>]`.

## Диагностика проблем {#troubleshooting}

::: details Плагин не запускается, статус `error`

1. Откройте карточку плагина в интерфейсе — текст ошибки показывается в
   `error_message`.
2. Проверьте `logs/ecosystem.log` по имени плагина и префиксу
   `[plugin:<id>]`.
3. Типичные причины:
   - не установлены зависимости — переустановите плагин с `force=true`;
   - неверный `entrypoint` или класс не наследует `BasePlugin`;
   - `api_version` не совпадает с версией SDK backend;
   - ошибка валидации конфигурации;
   - `Plugin <id> worker lost: ... (exit=...)` — воркер завершился; код выхода
     и последние строки вывода помогут найти причину.

:::

::: details Магазин не загружается

- Проверьте `PLUGIN_CATALOG_URL` в `env_config/.env`;
- проверьте доступность URL из контейнера/сервера;
- при недоступности сети используется кэш `plugins/.cache/index.json` — если
  кэша нет, вернётся ошибка 502;
- после публикации нового релиза нажмите «Обновить» в магазине или вызовите
  `POST /api/plugins/store/refresh`.

:::

::: details README не отображается

- Убедитесь, что в папке плагина есть `README.md`;
- для установленного плагина используется
  `GET /api/plugins/{name}/readme`;
- для магазина описание берётся из поля `description` в `index.json`
  (генерируется из `README.md` при релизе).

:::

::: details Не удаляется плагин с данными

При `purge=true` удаление блокируется, если к плагину привязаны устройства.
Отключите/удалите правила, использующие эти устройства, затем удалите сами
устройства и повторите удаление плагина. Либо используйте удаление без `purge`,
чтобы сохранить данные для переустановки.

:::

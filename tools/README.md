# tools

Служебные утилиты для документации. Не публикуются на сайте и не участвуют в
сборке.

## extract-altium.py

Собирает геометрию печатной платы из выходных файлов Altium Designer в JSON,
из которого потом генерируется SVG (`media-src/devices/<device>/make-board-svg.mjs`).

### Что нужно на входе

Папка `Project Outputs` (File → Fabrication Outputs → Gerber Files) с файлами:

| Файл | Зачем |
| --- | --- |
| `*.GM` (или `*.GKO`) | контур платы |
| `*.TXT` | сверловка в формате Excellon (начинается с `M48`) |
| `Pick Place*.txt` | позиции: `File → Assembly Outputs → Generates Pick and Place Files` |

Gerber верхней меди (`*.GTL`) не нужен: площадки не восстанавливаются, корпуса
рисуются по размерам из профиля.

### Запуск

```powershell
python tools/extract-altium.py `
  --src "C:\...\Project Outputs for UMNI-C1" `
  --profile media-src/devices/umni-c1/parts.json `
  --out media-src/devices/umni-c1/board-layout.json
```

Необязательные ключи `--outline`, `--drill`, `--place` задают имена файлов,
если автоматика не угадала.

### Профиль

Профиль — JSON, который решает, какие компоненты попадают в схему и какого они
размера. Один профиль на плату, лежит рядом с её генератором.

```json
{
  "terminalPitch": 5.08,
  "terminalDepth": 10.2,
  "terminalMinWidth": 0.8,
  "minHoleDiameter": 1.6,
  "kinds": [
    { "prefix": "DG129-5.08", "kind": "terminal", "pins": "-([0-9]+)P" },
    { "prefix": "HF46F", "kind": "relay", "size": [20.0, 7.0] },
    { "prefix": "B72207S0461K101", "kind": "varistor", "size": [3.5, 7.0] }
  ]
}
```

- `prefix` — начало имени футпринта в Pick and Place (регистр важен).
- `kind` — тип для генератора SVG (`terminal`, `relay`, `module`, `rj45`,
  `opto`, `varistor`, …). Новый тип = новый рендерер в генераторе.
- `size` — габарит корпуса в плане при повороте 0, мм: `[ширина, высота]`.
  Поворот 90/270 скрипт меняет местами сам.
- `pins` — регулярка по имени футпринта для колодок: число контактов берётся
  из имени, длина корпуса считается как `pins × terminalPitch + terminalMinWidth`.
- `minHoleDiameter` — отверстия меньше этого диаметра в JSON не попадают
  (обычно это выводы мелких деталей).

### Что получается

JSON в миллиметрах, ось Y — вниз, как в SVG:

```json
{
  "board": { "width": 156.2, "height": 86.9 },
  "holes": [{ "x": 0.0, "y": 86.34, "d": 1.6 }],
  "parts": [
    { "des": "K1_K1", "kind": "relay", "comment": "HF46F",
      "x": 88.35, "y": 55.11, "rot": 90, "w": 7.0, "h": 20.0, "pins": null }
  ]
}
```

`rot` уже пересчитан под SVG (по часовой стрелке), `y` перевёрнут относительно
Altium.

### Ограничения

- Контур берётся по габариту, скругления и вырезы не восстанавливаются.
- Размеры корпусов — из профиля, а не из Gerber: площадки длинных колодок
  физически не собрать в один bbox.
- Подписи контактов в Gerber штриховые, текстом не извлекаются. Их ведут
  отдельным файлом (у UMNI-C1 — `board-labels.json`).
- Пищалки, мелкие резисторы и конденсаторы в профиль обычно не попадают.

## Дальше

`media-src/devices/<device>/make-board-svg.mjs` читает `board-layout.json`
(и `board-labels.json`, если есть) и собирает SVG. Правила рисования описаны в
`AGENTS.md`, раздел «Board and wiring diagrams».

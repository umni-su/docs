#!/usr/bin/env python3
"""Собирает геометрию печатной платы из выходных файлов Altium Designer.

Из папки «Project Outputs» берутся:
  * контур платы      — Gerber `*.GM` (или `*.GKO`);
  * сверловка         — Excellon `*.TXT` (файл с заголовком M48);
  * позиции деталей   — «Pick Place*.txt» (Altium Pick and Place).

Размеры корпусов и список интересных компонентов задаются профилем (JSON),
поэтому один и тот же скрипт работает для разных плат.

Пример:
  python tools/extract-altium.py \
      --src "C:/Develop/PCB/.../Project Outputs for UMNI-C1" \
      --profile media-src/devices/umni-c1/parts.json \
      --out media-src/devices/umni-c1/board-layout.json

Результат — JSON в миллиметрах, ось Y направлена вниз (как в SVG):

  {
    "board": {"width": 156.2, "height": 86.9},
    "holes": [{"x": 0.0, "y": 86.3, "d": 1.6}],
    "parts": [{"des": "K1_K1", "kind": "relay", "x": 88.3, "y": 31.8,
               "rot": 90, "w": 7.0, "h": 20.0, "pins": null}]
  }

Oстальное (какие элементы рисовать и как) решает генератор SVG.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

MIL = 0.0254  # 1 mil в миллиметрах


# --- поиск файлов ------------------------------------------------------------
def pick(src: Path, patterns: list[str], what: str) -> Path:
    for pattern in patterns:
        found = sorted(src.glob(pattern))
        if found:
            return found[0]
    raise SystemExit(f"{what} не найден в {src} (искал: {', '.join(patterns)})")


def pick_drill(src: Path) -> Path:
    """Файл сверловки — тот *.TXT, что начинается с заголовка M48."""
    for path in sorted(src.glob("*.TXT")) + sorted(src.glob("*.DRL")):
        if read(path).lstrip().startswith("M48"):
            return path
    raise SystemExit(f"файл сверловки (M48) не найден в {src}")


def read(path: Path) -> str:
    return path.read_text(encoding="utf8", errors="ignore")


# --- контур ------------------------------------------------------------------
def read_outline(path: Path) -> tuple[float, float]:
    """Габарит платы по Gerber-контуру (4.4, миллиметры)."""
    xs, ys = [], []
    x = y = 0.0
    for line in read(path).splitlines():
        m = re.match(r"^(?:X(-?\d+))?(?:Y(-?\d+))?D0[12]\*$", line.strip())
        if not m:
            continue
        if m.group(1):
            x = int(m.group(1)) / 10000
        if m.group(2):
            y = int(m.group(2)) / 10000
        xs.append(x)
        ys.append(y)
    if not xs:
        raise SystemExit(f"в {path.name} нет координат контура")
    return round(max(xs), 2), round(max(ys), 2)


# --- сверловка ---------------------------------------------------------------
def read_holes(path: Path) -> list[tuple[float, float, float]]:
    """Отверстия Excellon: (x, y, диаметр) в миллиметрах."""
    text = read(path)
    tools = {t: float(v) for t, v in re.findall(r"T(\d\d)F00S00C([\d.]+)", text)}
    current, holes = None, []
    for line in text.splitlines():
        s = line.strip()
        mt = re.match(r"^T(\d\d)$", s)
        if mt:
            current = mt.group(1)
            continue
        mh = re.match(r"^X(-?\d+)Y(-?\d+)$", s)
        if mh and current:
            holes.append(
                (int(mh.group(1)) / 10000, int(mh.group(2)) / 10000, tools.get(current, 0.0))
            )
    return holes


# --- компоненты --------------------------------------------------------------
def read_parts(path: Path, profile: dict) -> list[dict]:
    """Разбирает Pick and Place и оставляет только компоненты из профиля."""
    kinds = profile["kinds"]
    parts = []
    for line in read(path).splitlines():
        m = re.match(
            r"^(\S+)\s+(.*?)\s+(TopLayer|BottomLayer)\s+(\S+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s",
            line,
        )
        if not m:
            continue

        designator, comment, layer, footprint = m.group(1), m.group(2), m.group(3), m.group(4)
        rule = next((k for k in kinds if footprint.startswith(k["prefix"])), None)
        if rule is None:
            continue

        x = float(m.group(5)) * MIL
        y = float(m.group(6)) * MIL
        rot = int(float(m.group(7))) % 360

        if rule.get("pins"):
            found = re.search(rule["pins"], footprint)
            if not found:
                exit(f"{designator}: не смог вытащить число контактов из {footprint}")
            pins = int(found.group(1))
            width = pins * profile["terminalPitch"] + profile["terminalMinWidth"]
            height = profile["terminalDepth"]
        else:
            width, height = rule["size"]

        if rot in (90, 270):
            width, height = height, width

        parts.append(
            {
                "des": designator,
                "kind": rule["kind"],
                "comment": comment.strip('"'),
                "x": round(x, 2),
                # Altium: Y вверх, поворот против часовой. В SVG — наоборот.
                "y": round(y, 2),
                "rot": (360 - rot) % 360,
                "w": round(width, 2),
                "h": round(height, 2),
                "pins": pins if rule.get("pins") else None,
            }
        )
    return parts


# --- сборка ------------------------------------------------------------------
def main() -> int:
    parser = argparse.ArgumentParser(
        description="Извлекает геометрию платы из выходных файлов Altium в JSON."
    )
    parser.add_argument("--src", required=True, type=Path, help="папка Project Outputs")
    parser.add_argument("--profile", required=True, type=Path, help="JSON с профилем платы")
    parser.add_argument("--out", required=True, type=Path, help="куда записать board-layout.json")
    parser.add_argument("--outline", default=None, help="имя Gerber-контура, если не *.GM")
    parser.add_argument("--drill", default=None, help="имя файла сверловки, если не *.TXT")
    parser.add_argument("--place", default=None, help="имя Pick and Place, если не *Pick Place*.txt")
    args = parser.parse_args()

    profile = json.loads(args.profile.read_text(encoding="utf8"))

    outline = args.src / args.outline if args.outline else pick(
        args.src, ["*.GM", "*.GKO", "*Edge_Cuts*"], "контур (*.GM)"
    )
    drill = args.src / args.drill if args.drill else pick_drill(args.src)
    place = args.src / args.place if args.place else pick(
        args.src, ["*Pick Place*.txt", "*Pick*Place*.csv", "*.csv"], "Pick and Place"
    )

    width, height = read_outline(outline)
    holes = read_holes(drill)
    parts = read_parts(place, profile)

    for part in parts:
        part["y"] = round(height - part["y"], 2)

    min_hole = profile.get("minHoleDiameter", 1.6)
    layout = {
        "board": {"width": width, "height": height},
        "holes": [
            {"x": round(x, 2), "y": round(height - y, 2), "d": d}
            for x, y, d in holes
            if d >= min_hole
        ],
        "parts": parts,
    }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(layout, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )

    print(f"плата {width} x {height} мм")
    print(f"отверстий >= {min_hole} мм: {len(layout['holes'])}, деталей: {len(parts)}")
    for p in parts:
        print(
            f"  {p['des']:10s} {p['kind']:8s} {p['x']:6.1f},{p['y']:6.1f} "
            f"rot={p['rot']:3d} {p['w']:.1f}x{p['h']:.1f}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())

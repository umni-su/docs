"""Извлекает геометрию платы UM-OT-01 из проекта EasyEDA (Standard PCB JSON).

Результат: media-src/devices/umni-ot-01/board-layout.json
Координаты переводятся в миллиметры от левого верхнего угла платы,
ось Y смотрит вниз (как в SVG).

EasyEDA хранит координаты в 1/10 mil (0.254 мм).
"""

import json
import re
from pathlib import Path

SRC = Path(r"D:\Yandex.Disk\ДОКУМЕНТЫ\!_Системы автоматизации\EasyEDA\projects\HOMECENTER-ESP\HC1OT\PCB_OPENTHERM D1MG.json")
OUT = Path(__file__).resolve().parent / "board-layout.json"

U = 0.254  # мм на единицу EasyEDA

data = json.loads(SRC.read_text(encoding="utf-8"))

# --- контур ------------------------------------------------------------------
def outline():
    for s in data["shape"]:
        f = s.split("~")
        if f[0] == "TRACK" and len(f) > 3 and f[2] == "10":
            pts = [float(v) for v in f[4].split()]
            xs = pts[0::2]
            ys = pts[1::2]
            return min(xs), min(ys), max(xs), max(ys)
    raise SystemExit("контур не найден")


x0, y0, x1, y1 = outline()
W, H = (x1 - x0) * U, (y1 - y0) * U


def mm(x, y):
    return round((x - x0) * U, 3), round((y - y0) * U, 3)


# --- посадочные места --------------------------------------------------------
parts = []
texts = []
logo = None

for s in data["shape"]:
    if s.startswith("LIB~"):
        head, *sub = s.split("#@$")
        m = re.search(r"package`([^`]+)`", head)
        name = m.group(1) if m else "?"
        if not name:
            continue
        f = head.split("~")
        px, py = mm(float(f[1]), float(f[2]))
        rot = int(f[4]) if f[4] else 0
        pads = []
        for item in sub:
            if item.startswith("PAD~"):
                p = item.split("~")
                shape = p[1]
                padx, pady = mm(float(p[2]), float(p[3]))
                pads.append(
                    {
                        "x": padx,
                        "y": pady,
                        "w": round(float(p[4]) * U, 2),
                        "h": round(float(p[5]) * U, 2),
                        "shape": shape,
                        "num": p[8] if len(p) > 8 else "",
                    }
                )
        parts.append({"package": name, "x": px, "y": py, "rot": rot, "pads": pads})
        continue

    if s.startswith("TEXT~"):
        f = s.split("~")
        # TEXT~L~x~y~stroke~rot~?~layer~~size~text~...
        text = f[10] if len(f) > 10 else ""
        layer = f[7]
        if not text or layer not in ("3",):
            continue
        if text in ("FRONT", "BACK"):
            continue
        tx, ty = mm(float(f[2]), float(f[3]))
        texts.append(
            {
                "text": text,
                "x": tx,
                "y": ty,
                "size": round(float(f[9]) * U, 2),
                "rot": int(float(f[5])),
            }
        )
        continue

    if s.startswith("SVGNODE~"):
        payload = s[s.index("{"):s.rindex("}") + 1]
        try:
            node = json.loads(payload)
        except json.JSONDecodeError:
            continue
        attrs = node.get("attrs", {})
        d = attrs.get("d")
        if not d or node.get("layerid") != "3":
            continue
        # путь в абсолютных координатах: переводим в мм
        tokens = re.findall(r"[A-Za-z]|-?\d*\.?\d+", d)
        out, i = [], 0
        for tok in tokens:
            if tok.isalpha():
                out.append(tok)
                i = 0
            else:
                v = float(tok)
                out.append(round((v - (x0 if i % 2 == 0 else y0)) * U, 3))
                i += 1
        logo = " ".join(str(x) for x in out)

layout = {
    "board": {"width": round(W, 2), "height": round(H, 2)},
    "parts": parts,
    "texts": texts,
    "logo": logo,
}

OUT.write_text(json.dumps(layout, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

print(f"плата: {W:.2f} x {H:.2f} мм")
print(f"деталей: {len(parts)}, подписей: {len(texts)}, логотип: {'да' if logo else 'нет'}")
for p in parts:
    print(f"  {p['package'][:32]:32s} {p['x']:7.2f} {p['y']:7.2f} rot={p['rot']:>3} pads={len(p['pads'])}")
for t in texts:
    print(f"  «{t['text']}» x={t['x']:.2f} y={t['y']:.2f} h={t['size']}")

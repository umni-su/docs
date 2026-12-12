// Генератор общего вида платы UMNI UM-OT-1 (вид сверху, 1 unit = 1 мм).
// Геометрия берётся из board-layout.json — он собран из проекта EasyEDA
// скриптом extract-easyeda.py. Ничего не рисуется «на глаз»: контур платы,
// посадки, подписи шелкографии и знак UMNI — из исходника.
//
// Запуск:  node media-src/devices/umni-ot-01/make-board-svg.mjs
// Результат: docs/public/img/devices/umni-ot-01/diagram-board.svg

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const OUT = resolve(ROOT, 'docs/public/img/devices/umni-ot-01/diagram-board.svg');
const layout = JSON.parse(readFileSync(resolve(HERE, 'board-layout.json'), 'utf8'));

const { width: W, height: H } = layout.board;

const C = {
  edge: '#57B985',
  board: '#1E7B4A',
  silk: '#EAF6EE',
  block: '#37A26C',
  blockEdge: '#2A7C4E',
  hole: '#123A26',
  screw: '#C9D3CE',
  screwRim: '#7F8D86',
  body: '#222222',
  pin: '#C6CCC7',
  gold: '#E0B24A',
};

const px = (n) => Number(n.toFixed(3));
const out = [];

const rect = (x, y, w, h, o = {}) => {
  const { fill = 'none', stroke, sw = 0.14, rx = 0, op } = o;
  out.push(
    `<rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="${px(rx)}" fill="${fill}"` +
      `${stroke ? ` stroke="${stroke}" stroke-width="${px(sw)}"` : ''}${op != null ? ` opacity="${op}"` : ''}/>`,
  );
};

const circle = (cx, cy, r, o = {}) => {
  const { fill = 'none', stroke, sw = 0.14, op } = o;
  out.push(
    `<circle cx="${px(cx)}" cy="${px(cy)}" r="${px(r)}" fill="${fill}"` +
      `${stroke ? ` stroke="${stroke}" stroke-width="${px(sw)}"` : ''}${op != null ? ` opacity="${op}"` : ''}/>`,
  );
};

const line = (x1, y1, x2, y2, o = {}) => {
  const { stroke = C.silk, sw = 0.14, cap = 'round', op } = o;
  out.push(
    `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" stroke="${stroke}"` +
      ` stroke-width="${px(sw)}" stroke-linecap="${cap}"${op != null ? ` opacity="${op}"` : ''}/>`,
  );
};

const text = (x, y, s, o = {}) => {
  const { size = 1.2, fill = C.silk, weight = 600, anchor = 'middle' } = o;
  out.push(
    `<text x="${px(x)}" y="${px(y)}" font-size="${px(size)}" font-weight="${weight}"` +
      ` text-anchor="${anchor}" fill="${fill}">${s}</text>`,
  );
};

// --- плата -------------------------------------------------------------------
rect(0, 0, W, H, { fill: C.edge, rx: 0.8, stroke: '#2E8F5E', sw: 0.2 });
rect(0.35, 0.35, W - 0.7, H - 0.7, { fill: C.board, rx: 0.6 });

// --- клеммники ---------------------------------------------------------------
const blocks = layout.parts.filter((p) => p.package.startsWith('KLS2'));
const BLOCK_DEPTH = 10.35;

for (const b of blocks) {
  const top = b.y < H / 2;
  const y = top ? 0.35 : H - BLOCK_DEPTH;
  rect(0.35, y, W - 0.7, BLOCK_DEPTH - 0.35, {
    fill: C.block,
    stroke: C.blockEdge,
    sw: 0.16,
    rx: 0.4,
  });

  b.pads.forEach((pad, i) => {
    // прорезь под провод — у наружного края
    const slotY = top ? 0.4 : H - 2.5;
    rect(pad.x - 1.0, slotY, 2.0, 2.1, { fill: C.hole, rx: 0.45 });
    rect(pad.x - 0.55, slotY + 0.45, 1.1, 1.2, { fill: '#3F6152', rx: 0.2 });

    circle(pad.x, pad.y, 1.62, { fill: C.screw, stroke: C.screwRim, sw: 0.18 });
    circle(pad.x, pad.y, 1.08, { fill: '#D7DFDA', stroke: '#A9B4AE', sw: 0.1 });
    line(pad.x - 1.38, pad.y + 0.68, pad.x + 1.38, pad.y - 0.68, { stroke: '#7C8A82', sw: 0.28 });
    line(pad.x - 0.95, pad.y + 0.47, pad.x + 0.95, pad.y - 0.47, { stroke: '#EDF2EF', sw: 0.12, op: 0.7 });
  });

  // перегородки между секциями — строго посередине между соседними винтами
  const xs = b.pads.map((v) => v.x).sort((a, b2) => a - b2);
  for (let i = 0; i < xs.length - 1; i += 1) {
    const sx = (xs[i] + xs[i + 1]) / 2;
    line(sx, y + 0.4, sx, y + BLOCK_DEPTH - 0.8, { stroke: C.blockEdge, sw: 0.1, op: 0.55 });
  }
}

// --- посадки -----------------------------------------------------------------
const bodyOf = (p) => {
  const pads = p.pads;
  const xs = pads.map((v) => v.x);
  const ys = pads.map((v) => v.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const n = p.package;

  if (n.startsWith('R0805')) {
    const vertical = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs);
    return [vertical ? [cx - 0.6, cy - 0.8, 1.2, 1.6] : [cx - 0.8, cy - 0.6, 1.6, 1.2], '#262626'];
  }
  if (n.startsWith('C0805') || n.startsWith('LED0805')) {
    const vertical = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs);
    return [vertical ? [cx - 0.6, cy - 0.8, 1.2, 1.6] : [cx - 0.8, cy - 0.6, 1.6, 1.2], '#D8CBAE'];
  }
  if (n.startsWith('OPTO')) return [[cx - 2.3, cy - 3.25, 4.6, 6.5], C.body];
  if (n.startsWith('SOT-223')) return [[cx - 1.75, cy - 2.2, 3.5, 5.0], C.body];
  if (n.startsWith('SOT-23')) return [[cx - 0.65, cy - 1.45, 1.3, 2.9], C.body];
  if (n.startsWith('MBS')) return [[cx - 1.95, cy - 2.3, 3.9, 4.6], C.body];
  if (n.startsWith('LL-34')) return [[cx - 0.72, cy - 1.75, 1.44, 3.5], C.body];
  return null;
};

for (const p of layout.parts) {
  if (p.package.startsWith('KLS2')) continue;

  if (p.package.startsWith('HDR')) {
    p.pads.forEach((pad) => {
      circle(pad.x, pad.y, 0.78, { fill: C.gold, stroke: '#9C7A2E', sw: 0.12 });
      circle(pad.x, pad.y, 0.38, { fill: C.board, stroke: '#9C7A2E', sw: 0.1 });
    });
    continue;
  }

  // SOT-223 рисуем «как настоящий»: три ножки, корпус и пятак-радиатор.
  // Родные площадки шириной 2.47 мм при шаге 2.3 сливаются в одну полосу.
  if (p.package.startsWith('SOT-223')) {
    const cx = p.x;
    const legs = p.pads.filter((v) => v.y < p.y);
    const tab = p.pads.filter((v) => v.y > p.y);
    const yLead = legs.reduce((s, v) => s + v.y, 0) / legs.length;
    const yTab = tab.length ? tab[0].y : yLead + 5.7;

    legs.forEach((pad) => rect(pad.x - 0.6, yLead - 0.55, 1.2, 1.35, { fill: C.pin, rx: 0.12 }));
    rect(cx - 1.25, yTab - 0.7, 2.5, 1.4, { fill: C.pin, rx: 0.12 });
    rect(cx - 3.25, yLead + 0.7, 6.5, yTab - yLead - 1.35, { fill: C.body, rx: 0.2 });
    circle(cx - 2.55, yLead + 1.35, 0.22, { fill: C.silk, op: 0.8 });
    continue;
  }

  p.pads.forEach((pad) => {
    rect(pad.x - pad.w / 2, pad.y - pad.h / 2, pad.w, pad.h, { fill: C.pin, rx: 0.1 });
  });
  const body = bodyOf(p);
  if (body) {
    const [bx, by, bw, bh] = body[0];
    rect(bx, by, bw, bh, { fill: body[1], rx: p.package.startsWith('LL-34') ? 0.35 : 0.16 });
    if (p.package.startsWith('SOT-23')) {
      circle(bx + 0.32, by + bh - 0.32, 0.15, { fill: C.silk, op: 0.85 });
    }
  }
}

// --- шелкография -------------------------------------------------------------
// Подписи из EasyEDA привязаны к базовой линии; центрируем по контактам.
const labels = [
  // верхний клеммник
  ['IN', 2.413, 12.6, 1.2],
  ['OUT', 7.493, 12.6, 1.2],
  ['GND', 12.573, 12.6, 1.2],
  // нижний клеммник
  ['OT1', 2.413, 75.9, 1.2],
  ['OT2', 7.493, 75.9, 1.2],
  ['VIN', 12.573, 75.9, 1.2],
  // разъём 1×4
  ['3V3', 3.683, 26.2, 0.82],
  ['IN', 6.223, 26.2, 0.82],
  ['OUT', 8.763, 26.2, 0.82],
  ['GND', 11.303, 26.2, 0.82],
];
for (const [s, x, y, size] of labels) {
  text(x, y, s, { size });
}

const WIDTH_PX = 420;
const HEIGHT_PX = Math.round((WIDTH_PX * H) / W);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH_PX}" height="${HEIGHT_PX}" viewBox="0 0 ${px(W)} ${px(H)}" font-family="Segoe UI, Arial, sans-serif" role="img" aria-label="Общий вид платы адаптера UMNI UM-OT-1: клеммы IN, OUT, GND сверху, OT1, OT2, VIN снизу">
<title>Общий вид платы адаптера UMNI UM-OT-1</title>
${out.join('\n')}
</svg>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg, 'utf8');
console.log(`ok: ${OUT}`);

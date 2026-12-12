// Генератор общего вида платы UMNI-C1 (v2), 1 unit = 1 мм.
// Геометрия — из board-layout.json (собран из Gerber + Pick&Place Altium).
//
// Запуск:  node media-src/devices/umni-c1/make-board-svg.mjs
// Результат: docs/public/img/devices/umni-c1/diagram-board.svg

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const OUT = resolve(ROOT, 'docs/public/img/devices/umni-c1/diagram-board.svg');
const layout = JSON.parse(readFileSync(resolve(HERE, 'board-layout.json'), 'utf8'));
// Подписи контактов: вытащены из схемы/наклейки, правятся отдельно от геометрии.
const LABELS = JSON.parse(readFileSync(resolve(HERE, 'board-labels.json'), 'utf8'));

const W = layout.board.width;
const H = layout.board.height;
const PITCH = 5.08;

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
  bodyLid: '#2E2E2E',
  metal: '#C9CFCB',
  cap: '#B8493F',
};

const px = (n) => Number(n.toFixed(2));
const out = [];

const rect = (x, y, w, h, o = {}) => {
  const { fill = 'none', stroke, sw = 0.18, rx = 0 } = o;
  out.push(
    `<rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="${px(rx)}" fill="${fill}"` +
      `${stroke ? ` stroke="${stroke}" stroke-width="${px(sw)}"` : ''}/>`,
  );
};

const circle = (cx, cy, r, o = {}) => {
  const { fill = 'none', stroke, sw = 0.18 } = o;
  out.push(
    `<circle cx="${px(cx)}" cy="${px(cy)}" r="${px(r)}" fill="${fill}"` +
      `${stroke ? ` stroke="${stroke}" stroke-width="${px(sw)}"` : ''}/>`,
  );
};

const line = (x1, y1, x2, y2, o = {}) => {
  const { stroke = C.silk, sw = 0.2, op } = o;
  out.push(
    `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" stroke="${stroke}"` +
      ` stroke-width="${px(sw)}" stroke-linecap="round"${op != null ? ` opacity="${op}"` : ''}/>`,
  );
};

const text = (x, y, s, o = {}) => {
  const { size = 2.6, fill = C.silk, weight = 700 } = o;
  out.push(
    `<text x="${px(x)}" y="${px(y)}" font-size="${px(size)}" font-weight="${weight}"` +
      ` text-anchor="middle" fill="${fill}">${s}</text>`,
  );
};

// --- плата -------------------------------------------------------------------
rect(0, 0, W, H, { fill: C.edge, rx: 1.6, stroke: '#2E8F5E', sw: 0.3 });
rect(0.45, 0.45, W - 0.9, H - 0.9, { fill: C.board, rx: 1.3 });

// --- монтажные отверстия -----------------------------------------------------
// Крупные отверстия этой платы — выводы модуля питания у левого края, а не
// крепёж, поэтому в общем виде их не рисуем.

// --- клеммники ---------------------------------------------------------------
function terminal(p) {
  const n = p.pins;
  const top = p.y < H / 2;
  const x0 = p.x - p.w / 2;
  const y0 = p.y - p.h / 2;
  const names = LABELS[p.des] ?? [];

  rect(x0, y0, p.w, p.h, { fill: C.block, stroke: C.blockEdge, sw: 0.2, rx: 0.5 });

  for (let i = 0; i < n; i += 1) {
    const cx = x0 + 0.4 + i * PITCH + (p.w - (n * PITCH + 0.8)) / 2 + PITCH / 2;
    const cy = p.y;

    // прорезь под провод — у наружного края
    const sy = top ? y0 + 0.3 : y0 + p.h - 2.4;
    rect(cx - 1.0, sy, 2.0, 2.1, { fill: C.hole, rx: 0.45 });

    circle(cx, cy, 1.6, { fill: C.screw, stroke: C.screwRim, sw: 0.18 });
    circle(cx, cy, 1.07, { fill: '#D7DFDA', stroke: '#A9B4AE', sw: 0.1 });
    line(cx - 1.36, cy + 0.66, cx + 1.36, cy - 0.66, { stroke: '#7C8A82', sw: 0.26 });
    line(cx - 0.94, cy + 0.46, cx + 0.94, cy - 0.46, { stroke: '#EDF2EF', sw: 0.12, op: 0.7 });

    if (i < n - 1) {
      line(cx + PITCH / 2, y0 + 0.35, cx + PITCH / 2, y0 + p.h - 0.35, {
        stroke: C.blockEdge,
        sw: 0.1,
        op: 0.55,
      });
    }

    // подпись контакта — вертикально, сразу за колодкой со стороны платы
    if (names[i]) {
      const ly = top ? y0 + p.h + 2.9 : y0 - 2.9;
      out.push(
        `<text x="${px(cx)}" y="${px(ly)}" font-size="2.2" font-weight="700" fill="${C.silk}"` +
          ` text-anchor="middle" transform="rotate(-90 ${px(cx)} ${px(ly)})">${names[i]}</text>`,
      );
    }
  }
}

// --- корпуса -----------------------------------------------------------------
function relay(p, n) {
  rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { fill: C.body, rx: 0.4 });
  rect(p.x - p.w / 2 + 0.9, p.y - p.h / 2 + 0.9, p.w - 1.8, p.h - 1.8, {
    fill: C.bodyLid,
    rx: 0.3,
  });
  text(p.x, p.y + 1.1, String(n), { size: 3.4, fill: '#98A39E' });
}

function module(p) {
  // ESP32-DevKitC: плата модуля и экранированный WROOM сверху
  rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { fill: '#141414', rx: 0.6 });
  rect(p.x - p.w / 2 + 0.8, p.y - p.h / 2 + 0.8, p.w - 1.6, p.h - 1.6, {
    fill: '#1C1C1C',
    rx: 0.4,
  });
  rect(p.x - 6.0, p.y - p.h / 2 + 8.0, 12.0, 13.0, { fill: C.metal, rx: 0.5 });
  text(p.x, p.y + p.h / 2 - 4.0, 'ESP32', { size: 2.6, fill: '#C9CFCB' });
}

function rj45(p) {
  // W5500 Lite: модуль у верхнего края, разъём смотрит наружу
  rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { fill: '#101010', rx: 0.5 });
  rect(p.x - p.w / 2 + 1.0, p.y - p.h / 2 + 1.0, p.w - 2.0, p.h - 2.0, {
    fill: '#1C1C1C',
    rx: 0.3,
  });
  rect(p.x - 3.4, p.y - p.h / 2 + 0.7, 6.8, 4.6, { fill: C.metal, rx: 0.3 });
  text(p.x, p.y + p.h / 2 - 3.4, 'W5500', { size: 2.4, fill: '#C9CFCB' });
}

function opto(p) {
  rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { fill: C.body, rx: 0.3 });
  circle(p.x - p.w / 2 + 1.0, p.y - p.h / 2 + 1.0, 0.3, { fill: C.silk, });
}

function varistor(p) {
  // Варистор лежит плашмя: синий корпус со скруглёнными краями.
  rect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, { fill: '#2F63B0', rx: p.h / 2 - 0.2 });
  rect(p.x - p.w / 2 + 0.7, p.y - p.h / 2 + 0.7, p.w - 1.4, p.h - 1.4, {
    fill: 'none',
    stroke: '#8FB6E8',
    sw: 0.16,
    rx: p.h / 2 - 0.6,
  });
}

// --- модули по краям ---------------------------------------------------------
// Слева вставляется плата питания (1×8), справа — UMNI DIO MOD (1×20).
// Оба модуля длиной 55 мм, по центру по высоте; разъёмы — обычные 2.54.
function edgeBoards() {
  const MODULE_LEN = 55;
  const cy = H / 2;
  const y0 = cy - MODULE_LEN / 2;

  const header = (x, pins) => {
    const total = (pins - 1) * 2.54;
    for (let i = 0; i < pins; i += 1) {
      const y = cy - total / 2 + i * 2.54;
      circle(x, y, 0.85, { fill: C.metal, stroke: '#8B9691', sw: 0.14 });
      circle(x, y, 0.42, { fill: '#12241C' });
    }
    if (pins > 1) {
      rect(x - 1.27, cy - total / 2 - 1.27, 2.54, total + 2.54, {
        fill: 'none',
        stroke: '#1B6F49',
        sw: 0.14,
        rx: 0.3,
      });
    }
  };

  // Плата питания
  rect(0.0, y0, 3.4, MODULE_LEN, { fill: '#2AA06A', stroke: '#1B6F49', sw: 0.2, rx: 0.3 });
  header(1.7, 8);
  out.push(
    `<text x="${px(4.8)}" y="${px(cy + 1.0)}" font-size="2.0" font-weight="600" fill="${C.silk}"` +
      ` text-anchor="middle" transform="rotate(-90 ${px(4.8)} ${px(cy + 1.0)})">12V VIN</text>`,
  );

  // Разъём UMNI DIO MOD
  rect(152.8, y0, 3.4, MODULE_LEN, { fill: '#2AA06A', stroke: '#1B6F49', sw: 0.2, rx: 0.3 });
  header(154.5, 20);
  circle(153.2, y0 - 1.6, 0.32, { fill: C.silk });
}

edgeBoards();

// Базовые элементы: клеммники, реле, модули, варисторы, оптроны.
// Мелкие и невыразительные узлы можно скрыть одной строкой.
const HIDDEN = new Set(['opto']);
const relays = layout.parts
  .filter((p) => p.kind === 'relay')
  .sort((a, b) => a.x - b.x
  );

for (const p of layout.parts) {
  if (HIDDEN.has(p.kind)) continue;
  if (p.kind === 'terminal') terminal(p);
  else if (p.kind === 'relay') relay(p, relays.indexOf(p) + 1);
  else if (p.kind === 'module') module(p);
  else if (p.kind === 'rj45') rj45(p);
  else if (p.kind === 'opto') opto(p);
  else if (p.kind === 'varistor') varistor(p);
}

const WIDTH_PX = 1250;
const HEIGHT_PX = Math.round((WIDTH_PX * H) / W);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH_PX}" height="${HEIGHT_PX}" viewBox="0 0 ${px(W)} ${px(H)}" font-family="Segoe UI, Arial, sans-serif" role="img" aria-label="Общий вид платы контроллера UMNI-C1: клеммники, модуль ESP32, Ethernet и реле">
<title>Общий вид платы UMNI-C1</title>
${out.join('\n')}
</svg>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg, 'utf8');
console.log(`ok: ${OUT}`);

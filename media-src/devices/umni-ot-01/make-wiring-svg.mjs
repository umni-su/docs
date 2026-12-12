// Генератор схемы подключения адаптера UMNI UM-OT-1 к газовому котлу.
// 1 unit = 1 мм, viewBox в миллиметрах, текст остаётся текстом.
//
// Запуск:  node media-src/devices/umni-ot-01/make-wiring-svg.mjs
// Результат: docs/public/img/devices/umni-ot-01/diagram-wiring-boiler.svg

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../../../docs/public/img/devices/umni-ot-01/diagram-wiring-boiler.svg');

const W = 190;
const H = 202;

const C = {
  ink: '#0F2A3A',
  inkSoft: '#345B72',
  board: '#1E7B4A',
  boardEdge: '#145C38',
  boardInk: '#EAF6EE',
  ctrlFill: '#E8F3FA',
  ctrlEdge: '#8FC7E4',
  boilerFill: '#FBEDEB',
  boilerEdge: '#DFA6A1',
  powerFill: '#F2F4F3',
  powerEdge: '#BEC8C3',
  wireCtrl: '#008DD2',
  wireBoiler: '#C6312B',
  wirePower: '#5F6F68',
  brand: '#006AA1',
};

const px = (n) => Number(n.toFixed(2));
const out = [];

function rect(x, y, w, h, o = {}) {
  const { fill = 'none', stroke, sw = 0.5, rx = 0 } = o;
  out.push(
    `<rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="${px(rx)}" fill="${fill}"` +
      `${stroke ? ` stroke="${stroke}" stroke-width="${px(sw)}"` : ''}/>`,
  );
}

function text(x, y, s, o = {}) {
  const { size = 3.2, fill = C.ink, weight = 400, anchor = 'middle', family } = o;
  out.push(
    `<text x="${px(x)}" y="${px(y)}" font-size="${px(size)}" font-weight="${weight}"` +
      ` text-anchor="${anchor}" fill="${fill}"${family ? ` font-family="${family}"` : ''} xml:space="preserve">${s}</text>`,
  );
}

function wire(d, color, arrow) {
  const marker = arrow ? ` marker-end="url(#${arrow === 'start' ? 'arrStart' : 'arr'})"` : '';
  out.push(
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="0.75" stroke-linejoin="round"` +
      ` stroke-linecap="round"${marker}/>`,
  );
}

// --- заголовок ---------------------------------------------------------------
text(8, 11, 'Подключение к газовому котлу по OpenTherm', {
  size: 5,
  weight: 700,
  anchor: 'start',
  fill: C.brand,
});

// --- контроллер --------------------------------------------------------------
rect(52, 24, 90, 24, { fill: C.ctrlFill, stroke: C.ctrlEdge, rx: 2 });
text(97, 36, 'Контроллер', { size: 4.2, weight: 600 });
text(97, 43, 'OpenTherm, отдельные TX и RX', { size: 3, fill: C.inkSoft });
text(86, 46.5, 'TX', { size: 3.2, weight: 600, fill: C.inkSoft });
text(100, 46.5, 'RX', { size: 3.2, weight: 600, fill: C.inkSoft });
text(114, 46.5, 'GND', { size: 3.2, weight: 600, fill: C.inkSoft });

// --- адаптер -----------------------------------------------------------------
rect(78, 58, 44, 96, { fill: C.board, stroke: C.boardEdge, rx: 2.5 });
text(100, 102, 'UMNI UM-OT-1', { size: 4.2, weight: 700, fill: C.boardInk });
text(100, 109, 'адаптер OpenTherm', { size: 3, fill: '#CBE9D8' });
text(86, 66, 'IN', { size: 3.4, weight: 700, fill: C.boardInk });
text(100, 66, 'OUT', { size: 3.4, weight: 700, fill: C.boardInk });
text(114, 66, 'GND', { size: 3.4, weight: 700, fill: C.boardInk });
text(86, 146, 'OT1', { size: 3.4, weight: 700, fill: C.boardInk });
text(100, 146, 'OT2', { size: 3.4, weight: 700, fill: C.boardInk });
text(114, 146, 'VIN', { size: 3.4, weight: 700, fill: C.boardInk });

// --- котёл -------------------------------------------------------------------
rect(10, 163, 56, 27, { fill: C.boilerFill, stroke: C.boilerEdge, rx: 2 });
text(38, 176, 'Газовый котёл', { size: 4.2, weight: 600 });
text(38, 183, 'шина OpenTherm', { size: 3, fill: '#7B4A45' });
text(61, 169, 'OT', { size: 3, weight: 600, fill: '#7B4A45' });
text(61, 186, 'OT', { size: 3, weight: 600, fill: '#7B4A45' });

// --- питание -----------------------------------------------------------------
rect(145, 166, 43, 30, { fill: C.powerFill, stroke: C.powerEdge, rx: 2 });
text(152, 173.5, '+', { size: 4, weight: 700, fill: C.wirePower });
text(181, 173.5, '−', { size: 4, weight: 700, fill: C.wirePower });
text(166.5, 184, 'Питание', { size: 4, weight: 600 });
text(166.5, 190.5, '3.3–12 В DC', { size: 3, fill: '#4A5A54' });

// --- провода -----------------------------------------------------------------
// контроллер → адаптер
wire('M 86 48 L 86 58', C.wireCtrl, 'end');
wire('M 100 58 L 100 48', C.wireCtrl, 'end');
wire('M 114 48 L 114 58', C.wireCtrl);

// адаптер → котёл
wire('M 86 154 L 86 171 L 66 171', C.wireBoiler);
wire('M 100 154 L 100 181 L 66 181', C.wireBoiler);

// питание
wire('M 152 166 L 152 160 L 114 160 L 114 154', C.wirePower);
wire('M 181 166 L 181 53 L 114 53', C.wirePower);

// узел общей земли
out.push(`<circle cx="114" cy="53" r="1.3" fill="${C.wirePower}"/>`);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="950" height="${Math.round((950 * H) / W)}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif" role="img" aria-label="Схема подключения адаптера UMNI UM-OT-1: IN, OUT и GND к контроллеру, OT1 и OT2 к котлу, VIN и GND к питанию 3.3–12 В">
<title>Схема подключения адаптера UMNI UM-OT-1 к газовому котлу</title>
<defs>
<marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="${C.wireCtrl}"/></marker>
</defs>
${out.join('\n')}
</svg>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg, 'utf8');
console.log(`ok: ${OUT}`);

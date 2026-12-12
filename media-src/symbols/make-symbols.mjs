// Генератор шаблонных символов для схем подключения.
// Один стиль на все: карточка со светлой заливкой (читается в тёмной теме),
// тёмный контур, фирменный акцент. viewBox 0 0 64 64.
//
// Запуск: node media-src/symbols/make-symbols.mjs
// Результат: docs/public/img/devices/_shared/symbol-*.svg

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(HERE, '../../docs/public/img/devices/_shared');

const C = {
  ink: '#3F5A4E',
  card: '#F4F8F6',
  accent: '#008DD2',
  soft: '#CFE8F5',
  metal: '#C9D3CE',
};

const wrap = (name, title, body) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 64 64" font-family="Segoe UI, Arial, sans-serif" role="img" aria-label="${title}">
<title>${title}</title>
<g fill="${C.card}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
${body}
</g>
</svg>
`;

const symbols = {};

// --- котёл -------------------------------------------------------------------
symbols['symbol-boiler'] = [
  'Котёл',
  // корпус
  '<rect x="16" y="20" width="32" height="28" rx="5"/>',
  // дымоход
  '<path d="M27 20V12h10v8"/>',
  // горелка
  `<circle cx="32" cy="34" r="5" fill="${C.soft}" stroke="none"/>`,
  `<path d="M32 29c2.6 2.4 3.6 4 3.6 5.4a3.6 3.6 0 0 1-7.2 0c0-1.4 1-3 3.6-5.4z" fill="${C.accent}" stroke="none"/>`,
  // патрубки
  '<path d="M24 48v10M40 48v10"/>',
];

// --- лампа -------------------------------------------------------------------
symbols['symbol-lamp'] = [
  'Лампа',
  '<path d="M24 40a12 12 0 1 1 16 0v6H24z"/>',
  '<rect x="25" y="46" width="14" height="5" rx="1.5"/>',
  '<path d="M28 51v5h8v-5"/>',
  // нити
  `<path d="M32 20v12M28 24l8 8M36 24l-8 8" stroke="${C.accent}" fill="none"/>`,
];

// --- насос -------------------------------------------------------------------
symbols['symbol-pump'] = [
  'Насос',
  '<circle cx="32" cy="32" r="13"/>',
  // крыльчатка
  `<path d="M32 24l6 12H26z" fill="${C.soft}" stroke="${C.accent}"/>`,
  // патрубки
  '<path d="M6 26h13v12H6z"/>',
  '<path d="M45 26h13v12H45z"/>',
];

// --- DS18B20 (TO-92) ---------------------------------------------------------
symbols['symbol-ds18b20'] = [
  'Датчик температуры DS18B20',
  '<path d="M22 34V26a10 10 0 0 1 20 0v8z"/>',
  '<path d="M24 34v10M32 34v10M40 34v10"/>',
  `<path d="M32 16v-8" stroke="${C.accent}"/>`,
  `<circle cx="32" cy="6" r="3" fill="${C.soft}" stroke="${C.accent}"/>`,
];

// --- NTC-термистор -----------------------------------------------------------
symbols['symbol-ntc'] = [
  'NTC-термистор',
  '<rect x="20" y="27" width="24" height="10" rx="1"/>',
  '<path d="M8 32h12M44 32h12"/>',
  `<path d="M16 48L44 18" stroke="${C.accent}"/>`,
  `<path d="M44 18h-7M44 18v7" stroke="${C.accent}"/>`,
];

mkdirSync(OUT_DIR, { recursive: true });
for (const [name, [title, ...body]] of Object.entries(symbols)) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 64 64" font-family="Segoe UI, Arial, sans-serif" role="img" aria-label="${title}">
<title>${title}</title>
<g fill="${C.card}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  ${body.join('\n  ')}
</g>
</svg>
`;
  writeFileSync(resolve(OUT_DIR, `${name}.svg`), svg, 'utf8');
  console.log('ok', `${name}.svg`);
}

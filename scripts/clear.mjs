// Очистка кэша VitePress и собранного сайта.
import fs from 'node:fs';

for (const dir of ['.vitepress/cache', '.vitepress/dist']) {
  fs.rmSync(dir, { recursive: true, force: true });
}

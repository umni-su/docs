import fs from 'node:fs';
import path from 'node:path';
import type { DefaultTheme } from 'vitepress';
import { contentRoot, routeFor } from './routes';

/**
 * Сайдбар собирается из дерева файлов.
 *
 * Порядок и подписи берутся из того, что уже было в репозитории:
 * `sidebar_position` и `sidebar_label` во front matter, `position` и `label`
 * в `_category_.json`. Отдельного файла с навигацией нет — добавили страницу,
 * она появилась в меню.
 *
 * Для английской локали в меню попадают только переведённые страницы.
 */
type FrontMatter = Record<string, string>;

type OrderedItem = {
  order: number;
  item: DefaultTheme.SidebarItem;
};

const LAST = 10_000;

function readFrontMatter(file: string): FrontMatter {
  const text = fs.readFileSync(file, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return {};

  const data: FrontMatter = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!field) continue;
    let value = field[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[field[1]] = value;
  }

  return data;
}

function readCategory(dir: string): { label?: string; position: number } {
  const file = path.join(dir, '_category_.json');
  if (!fs.existsSync(file)) return { position: LAST };

  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as {
    label?: string;
    position?: number;
  };

  return {
    label: data.label,
    position: typeof data.position === 'number' ? data.position : LAST,
  };
}

function pageLabel(rel: string, file: string): string {
  const frontMatter = readFrontMatter(file);
  return (
    frontMatter.sidebar_label ||
    frontMatter.title ||
    path.posix.basename(rel).replace(/\.md$/, '')
  );
}

function collectItems(
  dir: string,
  rel: string,
  skip: string[] = []
): DefaultTheme.SidebarItem[] {
  const entries: OrderedItem[] = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === '_category_.json') continue;
    if (skip.includes(entry.name)) continue;

    const childRel = rel ? `${rel}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      const category = readCategory(path.join(dir, entry.name));
      const indexFile = path.join(dir, entry.name, 'index.md');
      const hasIndex = fs.existsSync(indexFile);
      const children = collectItems(path.join(dir, entry.name), childRel);
      const label =
        category.label ||
        (hasIndex ? pageLabel(childRel, indexFile) : entry.name);

      // Папка только с `index.md` — это раздел из одной страницы. Без детей
      // его нельзя выводить группой, но и терять нельзя: показываем ссылкой.
      if (!children.length) {
        if (!hasIndex) continue;
        entries.push({
          order: category.position,
          item: { text: label, link: routeFor(`${childRel}/index.md`) },
        });
        continue;
      }

      entries.push({
        order: category.position,
        item: hasIndex
          ? {
              text: label,
              link: routeFor(`${childRel}/index.md`),
              collapsed: false,
              items: children,
            }
          : { text: label, collapsed: false, items: children },
      });

      continue;
    }

    if (entry.name === 'index.md' || !entry.name.endsWith('.md')) continue;

    const file = path.join(dir, entry.name);
    const frontMatter = readFrontMatter(file);
    const position = Number(frontMatter.sidebar_position);

    entries.push({
      order: Number.isFinite(position) ? position : LAST,
      item: {
        text: pageLabel(childRel, file),
        link: routeFor(childRel),
      },
    });
  }

  return entries.sort((a, b) => a.order - b.order).map((entry) => entry.item);
}

/** Сайдбар русской локали: всё дерево, кроме `en/`. */
export function ruSidebar(): DefaultTheme.SidebarItem[] {
  return collectItems(contentRoot, '', ['en']);
}

/** Сайдбар английской локали: только переведённые страницы. */
export function enSidebar(): DefaultTheme.SidebarItem[] {
  return collectItems(path.join(contentRoot, 'en'), 'en');
}

import fs from 'node:fs';
import path from 'node:path';

/**
 * Маршруты и rewrites.
 *
 * Контент лежит в `docs/`, как и раньше, но VitePress строит URL из пути
 * файла. Чтобы сохранить прежние адреса (`/docs/umni-uni/build`), каждая
 * страница переписывается в `docs/<путь>/index.md`: получается тот же
 * directory-style вывод, что был у Docusaurus, и он работает на любом
 * статическом хостинге без поддержки clean URLs.
 *
 * `docs/index.md` и `docs/en/index.md` — лендинги, их не переписываем.
 */
export const contentRoot = path.resolve(__dirname, '../docs');

const MD_RE = /\.md$/;

export function walkMarkdown(dir: string, prefix = ''): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...walkMarkdown(path.join(dir, entry.name), rel));
    } else if (MD_RE.test(entry.name)) {
      files.push(rel);
    }
  }

  return files;
}

function isLandingPage(rel: string): boolean {
  return rel === 'index.md' || rel === 'en/index.md';
}

function localePrefixFor(rel: string): string {
  return rel.startsWith('en/') ? '/en' : '';
}

/** Путь файла относительно корня локали, например `umni-uni/build.md`. */
function innerPathFor(rel: string): string {
  return rel.startsWith('en/') ? rel.slice('en/'.length) : rel;
}

function stemFor(rel: string): string {
  const inner = innerPathFor(rel);
  return inner.endsWith('/index.md')
    ? inner.slice(0, -'/index.md'.length)
    : inner.replace(MD_RE, '');
}

/** URL страницы с завершающим слешем: `/docs/umni-uni/build/`. */
export function routeFor(rel: string): string {
  if (rel === 'index.md') return '/';
  if (rel === 'en/index.md') return '/en/';
  return `${localePrefixFor(rel)}/docs/${stemFor(rel)}/`;
}

export function buildRewrites(): Record<string, string> {
  const rewrites: Record<string, string> = {};

  for (const rel of walkMarkdown(contentRoot)) {
    if (isLandingPage(rel)) continue;
    const locale = rel.startsWith('en/') ? 'en/' : '';
    rewrites[rel] = `${locale}docs/${stemFor(rel)}/index.md`;
  }

  return rewrites;
}

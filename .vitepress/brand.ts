/**
 * Брендинг сайта: имя, ссылки, логотипы и цвета.
 *
 * Пути начинаются с `/` и указывают в `public/`: VitePress копирует эту папку
 * в корень собранного сайта как есть.
 */
export const brand = {
  name: 'UMNI',
  title: 'UMNI Docs',
  tagline: 'Документация прошивки, приложения и экосистемы UMNI',
  url: 'https://docs.umni.su',
  github: 'https://github.com/umni-su',
  docsRepo: 'https://github.com/umni-su/docs',
  site: 'https://umni.su',
  favicon: '/img/brand/favicon.png',
  header: '/img/brand/header.webp',
  logo: {
    light: '/img/brand/umni-mini.png',
    dark: '/img/brand/umni-mini.png',
    alt: 'UMNI',
  },
  colors: {
    primary: '#008DD2',
    primaryDark: '#006AA1',
    primaryLight: '#109EE3',
  },
} as const;

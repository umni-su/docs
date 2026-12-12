import { defineConfig } from 'vitepress';
import type { Plugin } from 'vite';
import { brand } from './brand';
import { buildRewrites } from './routes';
import { enSidebar, ruSidebar } from './sidebar';

// Деплой: кастомный домен, поэтому base по умолчанию "/". Для временного
// поддомена задайте DOCS_URL и DOCS_BASE_URL в окружении сборки.
const siteUrl = (process.env.DOCS_URL || brand.url).replace(/\/$/, '');
const rawBase = process.env.DOCS_BASE_URL || '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

/**
 * Старые адреса BookStack (`/books/...`) обслуживаются статическими
 * заглушками в `docs/public/books/.../index.html`. GitHub Pages отдаёт
 * `index.html` для адреса каталога сам, а dev-сервер Vite — нет: он
 * возвращает оболочку приложения и человек видит 404. Плагин подставляет
 * путь к файлу, чтобы локально работало так же, как на проде.
 */
function bookStackRedirects(): Plugin {
  return {
    name: 'umni-bookstack-redirects',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/books/') || url.endsWith('.html')) return next();
        req.url = `${url.replace(/\/$/, '')}/index.html`;
        next();
      });
    },
  };
}

const searchTranslations = {
  button: {
    buttonText: 'Поиск',
    buttonAriaLabel: 'Поиск по документации',
  },
  modal: {
    displayDetails: 'Показать подробный список',
    resetButtonTitle: 'Сбросить',
    backButtonTitle: 'Закрыть поиск',
    noResultsText: 'Ничего не найдено по запросу',
    footer: {
      selectText: 'выбрать',
      selectKeyAriaLabel: 'Enter',
      navigateText: 'перейти',
      navigateUpKeyAriaLabel: 'Стрелка вверх',
      navigateDownKeyAriaLabel: 'Стрелка вниз',
      closeText: 'закрыть',
      closeKeyAriaLabel: 'Escape',
    },
  },
};

export default defineConfig({
  title: brand.title,
  description: brand.tagline,
  lang: 'ru-RU',
  base,
  srcDir: 'docs',

  // Directory-style вывод: страница `umni-uni/build.md` переписывается в
  // `docs/umni-uni/build/index.md`, поэтому URL остаются прежними и работают
  // на GitHub Pages без поддержки clean URLs.
  cleanUrls: false,
  rewrites: buildRewrites(),

  lastUpdated: true,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/img/brand/favicon.png' }],
    ['meta', { name: 'theme-color', content: brand.colors.primary }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: brand.title }],
  ],

  sitemap: { hostname: siteUrl },

  markdown: {
    theme: { light: 'github-light', dark: 'github-dark' },
  },

  vite: {
    plugins: [bookStackRedirects()],
    server: { port: 3000 },
  },

  locales: {
    root: {
      label: 'Русский',
      lang: 'ru-RU',
      description: brand.tagline,
      themeConfig: {
        nav: [
          { text: 'Документация', link: '/docs/intro/', activeMatch: '/docs/' },
          { text: 'Прошивка', link: '/docs/umni-uni/' },
          { text: 'UNI TOOL', link: '/docs/umni-uni-tool/' },
          { text: 'Экосистема', link: '/docs/ecosystem/' },
          { text: 'Разработчикам', link: '/docs/contributing/' },
        ],
        sidebar: { '/docs/': ruSidebar() },
        editLink: {
          pattern: `${brand.docsRepo}/edit/main/docs/:path`,
          text: 'Редактировать страницу',
        },
        footer: {
          message:
            'Документация активно развивается. Исправления и pull request приветствуются.',
          copyright: `© ${new Date().getFullYear()} UMNI`,
        },
        outline: { level: [2, 3], label: 'На этой странице' },
        docFooter: { prev: 'Назад', next: 'Далее' },
        lastUpdated: { text: 'Обновлено' },
        darkModeSwitchLabel: 'Тема',
        sidebarMenuLabel: 'Меню',
        returnToTopLabel: 'Наверх',
        langMenuLabel: 'Язык',
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      description: 'Documentation for UMNI firmware, tools, and the Smart Server ecosystem',
      themeConfig: {
        nav: [
          { text: 'Documentation', link: '/en/docs/intro/', activeMatch: '/en/docs/' },
          { text: 'Firmware', link: '/en/docs/umni-uni/' },
          { text: 'UNI TOOL', link: '/en/docs/umni-uni-tool/' },
          { text: 'Ecosystem', link: '/en/docs/ecosystem/' },
          // Страница ещё не переведена: ведём в русскую версию.
          { text: 'Developers', link: '/docs/contributing/' },
        ],
        sidebar: { '/en/docs/': enSidebar() },
        editLink: {
          pattern: `${brand.docsRepo}/edit/main/docs/:path`,
          text: 'Edit this page',
        },
        footer: {
          message: 'This translation is incomplete. Corrections and pull requests are welcome.',
          copyright: `© ${new Date().getFullYear()} UMNI`,
        },
        outline: { level: [2, 3], label: 'On this page' },
        docFooter: { prev: 'Previous', next: 'Next' },
        lastUpdated: { text: 'Updated' },
        search: { provider: 'local' },
      },
    },
  },

  themeConfig: {
    logo: {
      light: brand.logo.light,
      dark: brand.logo.dark,
      alt: brand.logo.alt,
    },
    siteTitle: brand.name,
    // Переключатель языка ведёт в корень английской локали. Английская версия
    // содержит только переведённые страницы, поэтому «та же страница на
    // английском» существует не всегда и дала бы 404.
    i18nRouting: false,
    // Поиск настраивается на верхнем уровне: индекс строится из конфига сайта,
    // а не из локали. Английская локаль ниже переопределяет блок без
    // русских подписей.
    search: {
      provider: 'local',
      options: { translations: searchTranslations },
    },
    socialLinks: [{ icon: 'github', link: brand.github }],
  },
});
